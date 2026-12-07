import { onScopeDispose, ref, watch, type Ref } from "vue";
import { message } from "ant-design-vue";
import type { AccountDto } from "@/model/account-model";
import { useAccountListStore } from "@/store/modules/account";
import { useAgentStore } from "@/store/modules/agent";
import { analyzeAccountQuestion, buildVerifyFixPreview, computeVerifyFingerprint, formatAccountOverviewResult, runAccountVerificationReport } from "@/utils/agent-lineage";
import { buildAccountPromptContext, buildCompactLineageSlice, captureSessionStaticBaseline, type StaticPromptIndex } from "@/utils/agent-account-context";
import { findMatchedModules } from "@/utils/agent-account-matching";
import { isAgentTransportAvailable, sendAgentChatStream, type AgentBackendStreamResult } from "@/utils/agent-sse";
import { uuid } from "@/utils/uuid";
import { isLinkagePreviewApplied } from "./agent-action-preview";
import { asChatMessage, getMessageAccountKey, type ChatAttachmentMeta, type ChatMessage, type MessageContext } from "./agent-chat-types";
import { appendUsageToMessage } from "./agent-message-usage";
import type { useAgentAttachments } from "./useAgentAttachments";
import type { useAgentChangeActions } from "./useAgentChangeActions";
import type { useAgentConversation } from "./useAgentConversation";
import type { useAgentNavigation } from "./useAgentNavigation";
import type { useAgentVerification } from "./useAgentVerification";

export function useAgentTurns(options: {
  activeUserName: Readonly<Ref<string>>;
  chatStreaming: Ref<boolean>;
  selection: Readonly<Ref<MessageContext["selection"] | null>>;
  navigation: Pick<ReturnType<typeof useAgentNavigation>, "account" | "accountKey" | "currentModule" | "captureContext" | "isMessageForCurrentAccount">;
  conversation: Pick<ReturnType<typeof useAgentConversation>, "busy" | "currentSession" | "messages" | "backendSessions" | "input" | "captureSession" | "ensureSession" | "reply" | "syncSession">;
  attachments: Pick<ReturnType<typeof useAgentAttachments>, "pendingAttachments" | "takePendingAttachments" | "filesForRetry">;
  actions: Pick<ReturnType<typeof useAgentChangeActions>, "routeActionsToReceiptOrPreview" | "tryImportJsonManifest">;
  verification: Pick<ReturnType<typeof useAgentVerification>, "canRunVerification" | "runVerification">;
}) {
  const agent = useAgentStore();
  const accounts = useAccountListStore();
  const { activeUserName, chatStreaming, selection } = options;
  const { account, accountKey, currentModule, captureContext, isMessageForCurrentAccount } = options.navigation;
  const { busy, currentSession, messages, backendSessions, input, captureSession, ensureSession, reply, syncSession } = options.conversation;
  const { pendingAttachments, takePendingAttachments, filesForRetry } = options.attachments;
  const { routeActionsToReceiptOrPreview, tryImportJsonManifest } = options.actions;
  const { canRunVerification, runVerification } = options.verification;

  const streamingTickNow = ref(Date.now());
  let streamingTimer: ReturnType<typeof setInterval> | null = null;

  function cancelAll() {
    agent.cancel();
  }

  watch(accountKey, () => {
    if (chatStreaming.value) agent.cancel();
  }, { flush: "sync" });

  onScopeDispose(() => {
    cancelAll();
    if (streamingTimer) {
      clearInterval(streamingTimer);
      streamingTimer = null;
    }
  });

  function resetTurnContext() {
    sessionStaticBaselines.clear();
  }

  const sessionStaticBaselines = new Map<string, StaticPromptIndex>();
  const MAX_SESSION_BASELINES = 30;
  function resolveSessionStaticBaseline(
    target: AccountDto,
    targetKey: string
  ): StaticPromptIndex {
    const sid = currentSession.value?.id || ensureSession().id;
    const key = `${sid}::${targetKey}`;
    const existing = sessionStaticBaselines.get(key);
    if (existing && existing.accountName === target.name) {
      sessionStaticBaselines.delete(key);
      sessionStaticBaselines.set(key, existing);
      return existing;
    }
    const fresh = captureSessionStaticBaseline(target);
    sessionStaticBaselines.set(key, fresh);
    if (sessionStaticBaselines.size > MAX_SESSION_BASELINES) {
      const oldest = sessionStaticBaselines.keys().next().value;
      if (oldest) sessionStaticBaselines.delete(oldest);
    }
    return fresh;
  }

  const ACTION_INTENT_RE =
    /新增|添加|增加|加一个|加一栏|加上|新建|创建|修改|更改|调整|改为|改成|设为|设置|取消|开启|关闭|删除|删掉|去掉|移除|重命名|改名|绑定|关联|修复|补齐/;

  function isAccountOverviewQuery(text: string): boolean {
    if (ACTION_INTENT_RE.test(text)) return false;
    return (
      /^(?:查看当前账套|账套概览|账套结构|当前账套概览)$/.test(text) ||
      /(?:账套|当前项目).*(?:概览|结构|全貌|清单|有哪些|多少个?(?:业务空间|文件夹|模块|字段|字典))/.test(
        text
      ) ||
      /(?:看看|查看|了解|总结|介绍)(?:一下)?(?:当前|这个)?账套/.test(text)
    );
  }


  function isReadOnlyAnalysisQuery(text: string, target: AccountDto): boolean {
    if (text === "分析当前对象") return true;
    if (ACTION_INTENT_RE.test(text)) return false;

    if (
      /^(?:分析|查看|查询|解释)/.test(text) ||
      /血缘|引用|哪里|哪些模块|什么公式|什么填充|什么链接|什么查询|结构/.test(text)
    ) {
      return true;
    }
    return findMatchedModules(target, null, text).length > 0;
  }


  function formatHistoryMessageContent(msg: ChatMessage): string {
    const parts: string[] = [];
    if (msg.content.trim()) parts.push(msg.content.trim());
    if (msg.role === "assistant" && msg.extraInfo) {
      if (msg.extraInfo.verifyCard) {
        const vc = msg.extraInfo.verifyCard;
        parts.push(
          `[已生成账套校验汇总：${vc.totalErrors} 报错 / ${vc.totalWarnings} 警告，如需解读或定向修复具体报错请调用 get_verify_issues]`
        );
      }
      if (msg.extraInfo.stepReceipt) {
        const r = msg.extraInfo.stepReceipt;
        const lines = r.summaryLines.slice(0, 4).join("；");
        parts.push(`[已执行变更${r.undone ? "（已撤销）" : ""}：${lines || r.moduleName || "完成"}]`);
      } else if (msg.extraInfo.linkagePreview) {
        const lp = msg.extraInfo.linkagePreview;
        const state = lp.applied ? "已确认执行" : lp.rejected ? "已取消" : "待确认";
        const lines = lp.executableSummaries.slice(0, 4).join("；");
        parts.push(`[${state}方案：${lines || lp.title}]`);
      } else if (msg.extraInfo.choices?.length) {
        parts.push(
          `[给出候选项：${msg.extraInfo.choices.map(c => c.label).join(" / ")}]`
        );
      }
    }
    return parts.join("\n").slice(0, 1200);
  }

  function buildChatHistorySlice(
    targetKey: string,
    userKey: string
  ): Array<{ role: "user" | "assistant"; content: string }> {
    const userIndex = messages.value.findIndex(msg => msg.key === userKey);
    if (userIndex < 0) return [];
    return messages.value
      .slice(0, userIndex)
      .filter(
        msg =>
          (msg.role === "user" || msg.role === "assistant") &&
          getMessageAccountKey(msg) === targetKey
      )
      .map(msg => ({
        role: msg.role as "user" | "assistant",
        content: formatHistoryMessageContent(msg)
      }))
      .filter(msg => msg.content.length > 0)
      .slice(-8);
  }


  async function finalizeAiStreamResult(
    assistantMsg: ChatMessage,
    streamRes: AgentBackendStreamResult,
    target: AccountDto,
    targetKey: string,
    label: string,
    promptText: string,
    sourceModule: typeof currentModule.value
  ) {
    const cleanText = [streamRes.warningText, streamRes.replyText]
      .filter(Boolean)
      .join("\n\n")
      .trim();
    if (cleanText) {
      assistantMsg.content = cleanText;
    } else if (streamRes.scene === "overview") {
      assistantMsg.content = "已为你整理当前账套结构概览：";
    } else if (streamRes.scene === "verify") {
      assistantMsg.content = "已完成当前账套校验：";
    } else if (streamRes.choices?.length) {
      assistantMsg.content = "检测到多义表达或分支选项，请选择需要执行的方案：";
    } else if (streamRes.actions.length) {
      assistantMsg.content = "已解析需求并生成变更方案：";
    } else if (!assistantMsg.content.trim()) {
      assistantMsg.content = "已完成分析。";
    }

    if (streamRes.scene === "overview") {
      const overview = formatAccountOverviewResult(target);
      if (!assistantMsg.extraInfo) assistantMsg.extraInfo = {};
      assistantMsg.extraInfo.lineageCard = overview.card;
      assistantMsg.extraInfo.verifyAccountKey = targetKey;
      return;
    }

    if (streamRes.scene === "verify") {
      const summary = runAccountVerificationReport(target);
      if (!assistantMsg.extraInfo) assistantMsg.extraInfo = {};
      assistantMsg.extraInfo.showCheckPageBtn = true;
      assistantMsg.extraInfo.verifyCard = summary.card;
      assistantMsg.extraInfo.verifyFingerprint = computeVerifyFingerprint(target);
      assistantMsg.extraInfo.verifyAccountKey = targetKey;
      return;
    }

    if (streamRes.scene === "lineage") {
      const analysis = analyzeAccountQuestion(
        target,
        streamRes.targetName || promptText,
        assistantMsg.context?.selection,
        sourceModule
      );
      if (!analysis.card) {
        assistantMsg.content = analysis.text;
        return;
      }
      if (!assistantMsg.extraInfo) assistantMsg.extraInfo = {};
      assistantMsg.extraInfo.lineageCard = analysis.card;
      assistantMsg.extraInfo.verifyAccountKey = targetKey;
      return;
    }

    if (streamRes.choices?.length) {
      if (!assistantMsg.extraInfo) assistantMsg.extraInfo = {};
      assistantMsg.extraInfo.choices = streamRes.choices.map(choice => ({
        ...choice,
        selected: false
      }));
      return;
    }

    if (streamRes.actions.length) {
      try {
        await routeActionsToReceiptOrPreview(
          assistantMsg,
          label,
          streamRes.actions,
          targetKey,
          streamRes.scene === "linkage_plan"
        );
      } catch (err) {
        const reason = err instanceof Error ? err.message : "变更执行失败";
        assistantMsg.content = `${assistantMsg.content}\n\n执行受阻：${reason}`.trim();
      }
    }
  }

  async function runAiChatPipeline(
    target: AccountDto,
    userMsg: ChatMessage,
    promptText: string,
    outgoingFiles: File[],
    fallbackNoTransportText?: string,
    replaceReply?: ChatMessage
  ) {
    const context = userMsg.context;
    if (!context?.accountKey || context.accountKey !== accountKey.value) {
      message.warning("请切回提问时的账套后再试");
      return;
    }
    const targetKey = context.accountKey;
    const sourceModule = context.moduleRid
      ? target.catalogs
          .flatMap(catalog => catalog.modules)
          .find(module => module.rid === context.moduleRid)
      : undefined;
    if (context.moduleRid && !sourceModule) {
      message.warning("提问时的模块已删除，请重新发送需求");
      return;
    }
    const noTransportText = fallbackNoTransportText ||
      "尚未配置可用模型服务，请点击右上角头像菜单中的「AI 模型配置」完成设置。";
    const turn = { source: userMsg, replace: replaceReply };
    if (!isAgentTransportAvailable(activeUserName.value)) {
      if (replaceReply) message.warning(noTransportText);
      else reply(noTransportText, { needsModelConfig: true }, turn);
      return;
    }

    const startedAt = Date.now();
    const assistantMsg = reply("", {
      streaming: true,
      thinking: {
        startedAt,
        stage: "正在整理账套上下文",
        steps: [{ stage: "正在整理账套上下文", atSec: 0 }],
        toolTraces: [],
        reasoningText: "",
        collapsed: true
      }
    }, turn);
    const remoteSession = backendSessions.value ? currentSession.value : undefined;
    const history = buildChatHistorySlice(targetKey, userMsg.key);
    const skipContextKeywordMatch = userMsg.extraInfo?.retrySkipMatch;
    const pushStage = (nextStage: string) => {
      const trace = assistantMsg.extraInfo?.thinking;
      if (!trace || !nextStage || trace.stage === nextStage) return;
      trace.stage = nextStage;
      const atSec = Math.max(0, Math.round((Date.now() - trace.startedAt) / 1000));
      const prev = trace.steps[trace.steps.length - 1];
      if (!prev || prev.stage !== nextStage) {
        trace.steps.push({ stage: nextStage, atSec });
      }
    };

    streamingTickNow.value = startedAt;
    if (streamingTimer) clearInterval(streamingTimer);
    streamingTimer = setInterval(() => {
      streamingTickNow.value = Date.now();
    }, 500);
    chatStreaming.value = true;

    try {
      const accountContext = buildAccountPromptContext(
        target,
        sourceModule,
        context.selection,
        {
          prompt: promptText,
          skipContextKeywordMatch,
          sessionBaseline: resolveSessionStaticBaseline(target, targetKey)
        }
      );
      const lineageSummary = buildCompactLineageSlice(
        target,
        sourceModule,
        skipContextKeywordMatch ? "" : promptText
      );
      const signal = agent.createAbortSignal();
      const streamRes = await sendAgentChatStream({
        prompt: promptText,
        accountName: target.name,
        currentModuleName: sourceModule?.name,
        selectedName: context.selection?.name || sourceModule?.name,
        userName: activeUserName.value,
        history,
        files: outgoingFiles,
        account: target,
        accountContext,
        lineageSummary,
        signal,
        onStage(stage) {
          pushStage(stage);
        },
        onToolTrace(traceItem) {
          const trace = assistantMsg.extraInfo?.thinking;
          if (!trace) return;
          if (!trace.toolTraces) trace.toolTraces = [];
          trace.toolTraces.push(traceItem);
        },
        onResetTokens() {
          assistantMsg.content = "";
        },
        onReasoningToken(chunk) {
          const trace = assistantMsg.extraInfo?.thinking;
          if (!trace) return;
          trace.reasoningText = `${trace.reasoningText || ""}${chunk}`;
        },
        onToken(chunk) {
          assistantMsg.content += chunk;
        }
      });
      if (targetKey !== accountKey.value) {
        throw new Error("生成期间已切换账套，本次变更未执行");
      }
      if (signal.aborted) throw new DOMException("已停止生成", "AbortError");
      if (!streamRes.connected) {
        if (replaceReply) throw new Error(noTransportText);
        assistantMsg.content =
          fallbackNoTransportText ||
          "当前未启用 AI 服务路由，请先在「AI 模型配置」中完成设置。";
        if (!assistantMsg.extraInfo) assistantMsg.extraInfo = {};
        assistantMsg.extraInfo.needsModelConfig = true;
        return;
      }
      if (streamRes.usage) {
        appendUsageToMessage(assistantMsg, streamRes.usage, activeUserName.value);
      }
      if (
        streamRes.toolTraces?.length &&
        assistantMsg.extraInfo?.thinking &&
        !assistantMsg.extraInfo.thinking.toolTraces?.length
      ) {
        assistantMsg.extraInfo.thinking.toolTraces = streamRes.toolTraces;
      }
      if (streamRes.reasoningText && assistantMsg.extraInfo?.thinking) {
        assistantMsg.extraInfo.thinking.reasoningText = streamRes.reasoningText;
      }
      if (streamRes.actions.length) {
        pushStage("正在预检并写入账套");
      }
      const label = outgoingFiles.length
        ? "文档辅助建模"
        : promptText.slice(0, 20) || "智能微调";
      await finalizeAiStreamResult(
        assistantMsg,
        streamRes,
        target,
        targetKey,
        label,
        promptText,
        sourceModule
      );
      if (assistantMsg.extraInfo?.thinking) {
        const trace = assistantMsg.extraInfo.thinking;
        trace.finishedAt = Date.now();
        trace.elapsedSeconds = Math.max(
          1,
          Math.round((streamRes.elapsedMs ?? (trace.finishedAt - trace.startedAt)) / 1000)
        );
        trace.stage = "已完成";
        trace.collapsed = true;
      }
    } catch (err) {
      if (replaceReply) {
        Object.assign(assistantMsg, replaceReply);
        assistantMsg.extraInfo = replaceReply.extraInfo;
        if (err instanceof Error && err.name !== "AbortError") message.warning(err.message);
        return;
      }
      if (err instanceof Error && err.name === "AbortError") {
        assistantMsg.content = assistantMsg.content.trim()
          ? `${assistantMsg.content}\n\n（已停止生成）`
          : "已停止生成。";
      } else {
        assistantMsg.content =
          err instanceof Error ? err.message : "智能服务调用失败";
      }
      if (assistantMsg.extraInfo?.thinking) {
        const trace = assistantMsg.extraInfo.thinking;
        trace.finishedAt = Date.now();
        trace.elapsedSeconds = Math.max(
          1,
          Math.round((trace.finishedAt - trace.startedAt) / 1000)
        );
        trace.collapsed = true;
      }
    } finally {
      chatStreaming.value = false;
      if (streamingTimer) {
        clearInterval(streamingTimer);
        streamingTimer = null;
      }
      if (assistantMsg.extraInfo) {
        delete assistantMsg.extraInfo.streaming;
      }
      captureSession();
      if (remoteSession) syncSession(remoteSession);
    }
  }


  function getThinkingElapsed(item: unknown): number {
    const msg = asChatMessage(item);
    const trace = msg.extraInfo?.thinking;
    if (!trace) return 0;
    if (trace.elapsedSeconds !== undefined) return trace.elapsedSeconds;
    const end = msg.extraInfo?.streaming
      ? streamingTickNow.value
      : trace.finishedAt ?? Date.now();
    return Math.max(0, Math.round((end - trace.startedAt) / 1000));
  }


  function findRetryQuestion(msg: ChatMessage): ChatMessage | undefined {
    if (
      msg.role !== "assistant" || msg.extraInfo?.streaming ||
      !msg.inReplyTo || !isMessageForCurrentAccount(msg)
    ) return;
    const replyIndex = messages.value.findIndex(item => item.key === msg.key);
    if (replyIndex <= 0) return;
    return messages.value.slice(0, replyIndex).find(item =>
      item.key === msg.inReplyTo && item.role === "user" && isMessageForCurrentAccount(item)
    );
  }

  function canRegenerateAssistant(item: unknown): boolean {
    return Boolean(findRetryQuestion(asChatMessage(item)));
  }

  async function regenerateAssistantMessage(item: unknown) {
    const msg = asChatMessage(item);
    if (!account.value || busy.value || chatStreaming.value) return;
    if (msg.extraInfo?.stepReceipt && !msg.extraInfo.stepReceipt.undone) {
      message.warning("该条回复已将变更写入账套，如需重试请先点击「撤销此步」");
      return;
    }
    const userMsg = findRetryQuestion(msg);
    if (!userMsg) {
      message.warning("请切回原账套并选择已绑定提问的回复后再试");
      return;
    }
    const promptToRun = userMsg.extraInfo?.retryPrompt || userMsg.content.trim();
    const outgoingFiles = filesForRetry(userMsg.extraInfo?.attachments ?? []);
    if (!outgoingFiles) {
      message.warning("原附件已失效，请重新添加后再发送");
      return;
    }
    if (!promptToRun && !outgoingFiles.length) {
      message.warning("该轮提问缺少文本内容且附件缓存已失效，请重新发送");
      return;
    }

    await runAiChatPipeline(
      account.value,
      userMsg,
      promptToRun || `请结合当前账套结构分析并处理附件：${outgoingFiles.map(f => f.name).join("、")}`,
      outgoingFiles,
      undefined,
      msg
    );
  }


  async function askAiToExplainVerifyCard(rawItem?: unknown) {
    const item = rawItem ? asChatMessage(rawItem) : undefined;
    if (!account.value || busy.value || chatStreaming.value) return;
    if (item && !isMessageForCurrentAccount(item)) {
      const ownerName = item.extraInfo?.verifyCard?.accountName || "其他账套";
      message.warning(`该校验结果属于「${ownerName}」，请切回原账套后再试`);
      return;
    }

    const target = account.value;
    const plan = buildVerifyFixPreview(target);
    const compactIssues = plan.items.map((issue, idx) => ({
      index: idx + 1,
      level: issue.level,
      category: issue.majorLabel,
      type: issue.typeLabel,
      path: issue.path,
      value: issue.value,
      msg: issue.msg,
      strategy: issue.strategy
    }));

    const session = ensureSession("校验报错排查");
    session.updatedAt = Date.now();
    const structuredPrompt = [
      `请帮我分析账套「${plan.accountName}」当前原生校验结果（共 ${plan.totalErrors} 报错、${plan.totalWarnings} 警告）：`,
      "1. 请按根因和模块归类梳理报错与警告，指出哪些属于连带报错（修好源头可一并消除）；",
      "2. 标注哪些可在「查看修复方案」中批量处理，哪些需补充条件/关联配置或手工调整；",
      "3. 高效排查方式：优先直接依据下方校验明细中的 category/type/path/value/msg/strategy 完成归因（首尾空字符、未完整定义等无需查表）；仅当确实需要确认关联字段或规则是否存在时，才在同一轮并发调用 get_module_detail（建议传 detailMode:\"summary\" 控制体积）；",
      "4. 先仅做诊断解读（scene 设为 query，暂不直接输出修改 actions），最后询问我想先修复哪几条或哪个模块。",
      `当前校验明细 JSON：${JSON.stringify(compactIssues)}`
    ].join("\n");

    const userMsg: ChatMessage = {
      key: uuid(32),
      role: "user",
      content: "请帮我排查并解读当前账套的校验报错与警告",
      createdAt: Date.now(),
      context: captureContext(),
      extraInfo: {
        retryPrompt: structuredPrompt,
        retrySkipMatch: true
      }
    };
    session.messages.push(userMsg);

    await runAiChatPipeline(
      target,
      userMsg,
      structuredPrompt,
      [],
      "尚未配置 AI 模型服务。可点击下方按钮或右上角头像下拉开启「AI 模型配置」，当前也可点击「查看修复方案」或「打开校验结果页」逐条查看。"
    );
  }


  async function askAiToRepairLinkagePreview(item: unknown) {
    const msg = asChatMessage(item);
    const preview = msg.extraInfo?.linkagePreview;
    if (!preview || isLinkagePreviewApplied(msg) || preview.rejected || busy.value || chatStreaming.value) return;
    if (!account.value || !preview.accountKey || preview.accountKey !== accountKey.value) {
      message.warning("当前打开账套已切换，请切回原账套后再试");
      return;
    }
    preview.rejected = true;
    const target = account.value;
    const diagnosticLines = [
      `请根据以下预检失败信息修正刚才的变更方案「${preview.title}」：`,
      ...preview.blockedItems.map(
        b => `- 拦截 [${b.code}] ${b.targetPath || b.actionType}：${b.reason}（建议：${b.suggestion}）`
      ),
      ...preview.newErrorsPreview.map(errTxt => `- 预计新增校验报错：${errTxt}`),
      `原动作列表 JSON：${JSON.stringify(preview.actions)}`
    ].join("\n");

    const session = ensureSession("修正变更方案");
    session.updatedAt = Date.now();
    const userMsg: ChatMessage = {
      key: uuid(32),
      role: "user",
      content: "请修正上述方案中的拦截项与校验问题",
      createdAt: Date.now(),
      context: captureContext(),
      extraInfo: {
        retryPrompt: diagnosticLines
      }
    };
    session.messages.push(userMsg);

    await runAiChatPipeline(
      target,
      userMsg,
      diagnosticLines,
      []
    );
  }


  async function submit(value: string) {
    const trimmed = value.trim();
    const hasFiles = pendingAttachments.value.length > 0;
    if ((!trimmed && !hasFiles) || busy.value || chatStreaming.value) return;

    const target = account.value;
    const draftKey = currentSession.value?.draftAccountKey;
    if (
      (draftKey && draftKey !== accountKey.value) ||
      pendingAttachments.value.some(item => item.accountKey && item.accountKey !== accountKey.value)
    ) {
      message.warning("这份重发草稿属于原账套，请切回原账套，或清空草稿和附件后再发送");
      return;
    }
    if (target && !target.save_url && !target.uid) {
      target.uid = uuid(32);
      accounts.updateStore();
    }
    const targetKey = accountKey.value;
    const isVerifyCmd =
      !hasFiles && /^(?:账套校验|校验(?:当前)?账套|检查错误)$/.test(trimmed);

    if (isVerifyCmd && !canRunVerification(target)) return;

    const outgoingPending = takePendingAttachments();
    const outgoingMetas: ChatAttachmentMeta[] = outgoingPending.map(
      ({ id, name, size, mime, kind }) => ({ id, name, size, mime, kind })
    );
    const outgoingFiles = outgoingPending.map(item => item.file);

    input.value = "";
    const sessionTitleSeed = trimmed || outgoingMetas[0]?.name || "新会话";
    const session = ensureSession(sessionTitleSeed);
    session.draft = "";
    delete session.draftAccountKey;
    session.updatedAt = Date.now();
    if (!session.messages.length) session.title = sessionTitleSeed.slice(0, 24);
    const context = captureContext();
    const userMsg: ChatMessage = {
      key: uuid(32),
      role: "user",
      content: trimmed,
      createdAt: Date.now(),
      context,
      ...(outgoingMetas.length ? { extraInfo: { attachments: outgoingMetas } } : {})
    };
    session.messages.push(userMsg);
    if (!target) {
      reply("请先打开或创建账套。");
      return;
    }

    if (outgoingFiles.length) {
      const jsonOnly =
        outgoingPending.length === 1 &&
        outgoingPending[0].kind === "json" &&
        !trimmed;
      if (jsonOnly) {
        await tryImportJsonManifest(outgoingFiles[0], target, targetKey);
        return;
      }

      const jsonItems = outgoingPending.filter(att => att.kind === "json");
      const nonJsonItems = outgoingPending.filter(att => att.kind !== "json");

      let importedCount = 0;
      for (const item of jsonItems) {
        if (await tryImportJsonManifest(item.file, target, targetKey)) {
          importedCount++;
        }
      }
      if (nonJsonItems.length) {
        const names = nonJsonItems.map(item => item.name).join("、");
        await runAiChatPipeline(
          target,
          userMsg,
          trimmed || `请结合当前账套结构分析并处理附件：${names}`,
          nonJsonItems.map(item => item.file),
          `已接收 ${names}。尚未连接 AI 模型服务，可点击下方按钮或右上角头像下拉开启「AI 模型配置」，当前也可在对话框询问模块影响范围或点击「账套校验」。`
        );
        return;
      }
      if (!importedCount) {
        reply("JSON 文件解析未通过，请检查清单格式或直接输入需求说明。");
      }
      return;
    }

    if (isVerifyCmd) {
      await runVerification(target, targetKey, session.id, userMsg);
    } else if (/^(?:查看当前账套|账套概览)$/.test(trimmed)) {
      const overview = formatAccountOverviewResult(target);
      reply(overview.text, {
        lineageCard: overview.card,
        verifyAccountKey: targetKey
      });
    } else if (
      !isAgentTransportAvailable(activeUserName.value) &&
      isAccountOverviewQuery(trimmed)
    ) {
      const overview = formatAccountOverviewResult(target);
      reply(overview.text, {
        lineageCard: overview.card,
        verifyAccountKey: targetKey
      });
    } else if (
      !isAgentTransportAvailable(activeUserName.value) &&
      isReadOnlyAnalysisQuery(trimmed, target)
    ) {
      const analysis = analyzeAccountQuestion(
        target,
        trimmed,
        selection.value,
        currentModule.value
      );
      reply(analysis.text, { lineageCard: analysis.card, verifyAccountKey: targetKey });
    } else {
      await runAiChatPipeline(
        target,
        userMsg,
        trimmed,
        [],
        "尚未配置 AI 模型服务。可点击下方按钮完成模型配置，或直接询问指定模块的影响范围、点击「账套校验」检查账套问题。"
      );
    }
  }


  return {
    cancelAll, resetTurnContext, submit, getThinkingElapsed, canRegenerateAssistant, regenerateAssistantMessage,
    askAiToExplainVerifyCard, askAiToRepairLinkagePreview
  };
}
