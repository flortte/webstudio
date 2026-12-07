import { computed, ref, type Ref } from "vue";
import { storeToRefs } from "pinia";
import { message } from "ant-design-vue";
import type { AccountDto } from "@/model/account-model";
import { useAgentStore } from "@/store/modules/agent";
import { buildVerifyFixPreview, computeVerifyFingerprint, runAccountVerificationReport, type VerifyFixPreviewPlan, type VerifyFixStrategy } from "@/utils/agent-lineage";
import { isAgentTransportAvailable, requestVerifyFixProposals } from "@/utils/agent-sse";
import { asChatMessage, getMessageAccountKey, type ChatMessage } from "./agent-chat-types";
import { appendUsageToMessage } from "./agent-message-usage";
import type { useAgentConversation } from "./useAgentConversation";
import type { useAgentNavigation } from "./useAgentNavigation";

export function useAgentVerification(options: {
  navigation: Pick<ReturnType<typeof useAgentNavigation>, "account" | "accountKey" | "isMessageForCurrentAccount">;
  conversation: Pick<ReturnType<typeof useAgentConversation>, "busy" | "messages" | "currentSession" | "backendSessions" | "captureSession" | "reply" | "syncSession">;
  activeUserName: Readonly<Ref<string>>;
  onChanged: () => void;
}) {
  const agent = useAgentStore();
  const { undoStack } = storeToRefs(agent);
  const { account, accountKey, isMessageForCurrentAccount } = options.navigation;
  const { busy, messages, currentSession, backendSessions, captureSession, reply, syncSession } = options.conversation;
  const { activeUserName, onChanged } = options;

  const verifyBusy = ref(false);
  let lastVerifyAt = 0;

  const fixPreviewOpen = ref(false);
  const fixPreview = ref<VerifyFixPreviewPlan | null>(null);
  const activeFixMessageKey = ref("");
  const activeFixAccountKey = ref("");
  const fixStale = ref(false);
  const fixFilter = ref<"all" | VerifyFixStrategy>("all");
  const filteredFixItems = computed(() => {
    const list = fixPreview.value?.items ?? [];
    if (fixFilter.value === "all") return list;
    return list.filter(item => item.strategy === fixFilter.value);
  });
  const selectedFixCount = computed(
    () =>
      (fixPreview.value?.items ?? []).filter(
        item => item.strategy !== "manual" && item.checked
      ).length
  );

  const fixCrossAccount = computed(() => {
    if (!fixPreviewOpen.value || !fixPreview.value) return false;
    return !activeFixAccountKey.value || activeFixAccountKey.value !== accountKey.value;
  });

  async function hydrateAiFixProposalsIfAvailable(
    plan: VerifyFixPreviewPlan,
    targetAccount: AccountDto,
    targetMsg?: ChatMessage
  ) {
    if (!isAgentTransportAvailable(activeUserName.value)) return;
    const aiItems = plan.items.filter(item => item.strategy === "ai");
    if (!aiItems.length) return;
    const session = backendSessions.value ? currentSession.value : undefined;
    try {
      const proposals = await requestVerifyFixProposals(aiItems, targetAccount, {
        userName: activeUserName.value,
        onUsage(fixUsage) {
          if (targetMsg) appendUsageToMessage(targetMsg, fixUsage, activeUserName.value);
        }
      });
      for (const proposal of proposals) {
        const matched = plan.items.find(item => item.id === proposal.id);
        if (matched) {
          matched.beforeValue = matched.value;
          matched.afterValue = proposal.afterValue;
          matched.suggestion = proposal.suggestion;
          matched.actions = proposal.actions;
        }
      }
      if (session) syncSession(session);
    } catch (err) {
      message.warning(err instanceof Error ? err.message : "获取智能修复建议失败");
    }
  }

  async function openFixPlan(rawItem: unknown) {
    const item = asChatMessage(rawItem);
    if (!account.value) return;
    if (!item.extraInfo) item.extraInfo = {};
    const sameAccount = isMessageForCurrentAccount(item);
    if (!item.extraInfo.fixPlan) {
      if (!sameAccount) {
        const ownerName = item.extraInfo.verifyCard?.accountName || "其他账套";
        message.warning(`该校验结果属于「${ownerName}」，请切回原账套，或点击下方「账套校验」检查当前账套`);
        return;
      }
      const built = buildVerifyFixPreview(account.value);
      item.extraInfo.fixPlan = built;
      item.extraInfo.verifyAccountKey = accountKey.value;
      fixStale.value = false;
      void hydrateAiFixProposalsIfAvailable(built, account.value, item);
    } else {
      const cached = item.extraInfo.fixPlan;
      fixStale.value =
        sameAccount &&
        !cached.applied &&
        Boolean(cached.fingerprint) &&
        cached.fingerprint !== computeVerifyFingerprint(account.value);
    }
    activeFixMessageKey.value = item.key;
    activeFixAccountKey.value = getMessageAccountKey(item) || "";
    fixPreview.value = item.extraInfo.fixPlan;
    fixFilter.value = "all";
    fixPreviewOpen.value = true;
  }

  function regenerateFixPlan() {
    if (!account.value || fixCrossAccount.value) return;
    const nextPlan = buildVerifyFixPreview(account.value);
    const targetMsg = messages.value.find(m => m.key === activeFixMessageKey.value);
    if (targetMsg) {
      if (!targetMsg.extraInfo) targetMsg.extraInfo = {};
      targetMsg.extraInfo.fixPlan = nextPlan;
      targetMsg.extraInfo.verifyAccountKey = accountKey.value;
    }
    activeFixAccountKey.value = accountKey.value;
    fixPreview.value = nextPlan;
    fixStale.value = false;
    fixFilter.value = "all";
    void hydrateAiFixProposalsIfAvailable(nextPlan, account.value, targetMsg);
    message.success("已重新生成修复方案");
  }


  async function confirmFixPreview() {
    const plan = fixPreview.value;
    if (!plan || plan.applied || fixStale.value || fixCrossAccount.value || busy.value) {
      return;
    }
    const selected = plan.items.filter(
      item => item.strategy !== "manual" && item.checked
    );
    if (!selected.length) {
      message.warning("请至少勾选 1 项待修复问题");
      return;
    }

    const executable = selected.filter(
      item =>
        item.strategy === "direct" ||
        (item.strategy === "ai" && Array.isArray(item.actions) && item.actions.length > 0)
    );
    const unreadyAiCount = selected.length - executable.length;

    if (!executable.length) {
      message.info("所选问题暂未生成可自动应用的替换方案，请配置 AI 模型服务或手动修改");
      return;
    }

    const result = await agent.applyFixItems(
      executable,
      activeFixAccountKey.value
    );
    if (!result) return;

    plan.applied = true;
    fixPreviewOpen.value = false;
    captureSession();
    onChanged();

    const recheck = runAccountVerificationReport(result.after);
    const recheckFp = computeVerifyFingerprint(result.after);
    const topRecord = undoStack.value[undoStack.value.length - 1];
    const pendingHint = unreadyAiCount
      ? `；另有 ${unreadyAiCount} 项需配置 AI 模型后生成修复方案或人工处理`
      : "";
    reply(
      `已修复 ${result.verifyDiff.fixedCount} 处问题（剩余 ${recheck.totalErrors} 处错误、${recheck.totalWarnings} 处警告${pendingHint}）。`,
      {
        showCheckPageBtn: true,
        verifyCard: recheck.card,
        verifyFingerprint: recheckFp,
        verifyAccountKey: result.targetAccountKey,
        stepReceipt: {
          snapshotId: topRecord?.id,
          accountKey: result.targetAccountKey || accountKey.value,
          summaryLines: result.summaryLines,
          newErrorsCount: result.verifyDiff.newErrors.length,
          newWarningsCount: result.verifyDiff.newWarnings.length,
          totalErrorsAfter: recheck.totalErrors,
          undone: false
        }
      }
    );
  }

  function canRunVerification(target: AccountDto | undefined) {
    if (verifyBusy.value || Date.now() - lastVerifyAt < 1000) {
      message.warning("校验刚执行过，请勿连续重复点击");
      return false;
    }
    if (target) {
      const currentFp = computeVerifyFingerprint(target);
      const lastMsg = messages.value[messages.value.length - 1];
      if (
        lastMsg?.extraInfo?.verifyCard &&
        isMessageForCurrentAccount(lastMsg) &&
        lastMsg.extraInfo.verifyFingerprint === currentFp
      ) {
        lastVerifyAt = Date.now();
        message.info("当前账套自上次校验后未发生变化，已是最新校验结果");
        return false;
      }
    }

    return true;
  }

  async function runVerification(target: AccountDto, targetKey: string, sessionId: string, userMsg: ChatMessage) {
    verifyBusy.value = true;
    lastVerifyAt = Date.now();
    try {
      await new Promise(resolve => setTimeout(resolve, 250));
      if (targetKey !== accountKey.value || sessionId !== currentSession.value?.id) return;
      const summary = runAccountVerificationReport(target);
      const verifyFingerprint = computeVerifyFingerprint(target);
      reply(summary.reportText, {
        showCheckPageBtn: true,
        verifyCard: summary.card,
        verifyFingerprint,
        verifyAccountKey: targetKey
      }, { source: userMsg });
    } finally {
      verifyBusy.value = false;
    }
  }

  function resetFixPreview() {
    fixPreviewOpen.value = false;
    fixPreview.value = null;
  }

  function prepareVerificationRerun() {
    fixPreviewOpen.value = false;
    lastVerifyAt = 0;
  }

  function setFixChecked(id: string, checked: boolean) {
    const plan = fixPreview.value;
    if (!plan || plan.applied || fixStale.value || fixCrossAccount.value) return;
    const item = plan.items.find(issue => issue.id === id);
    if (item && item.strategy !== "manual") item.checked = checked;
  }

  return {
    verifyBusy, fixPreviewOpen, fixPreview, fixStale, fixFilter, fixCrossAccount, filteredFixItems,
    selectedFixCount, openFixPlan, regenerateFixPlan, confirmFixPreview, resetFixPreview, setFixChecked,
    canRunVerification, runVerification, prepareVerificationRerun
  };
}
