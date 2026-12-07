/* 统一直连与平台的对话、流式事件处理和校验修复请求，将响应交给页面。 */
import { toRaw } from "vue";
import { agentFetch, agentJson } from "@/api/agent";
import type {
  AccountDto,
  DictionariesInfoDto,
  ModuleInfoDto
} from "@/model/account-model";
import {
  preflightAgentActions,
  type AgentAction,
  type PreflightResult
} from "@/utils/agent-executor";
import type { VerifyFixPreviewItem } from "@/utils/agent-lineage";
import {
  inferModelProviderLabel,
  loadAgentModelConfig,
  normalizeBaseUrl,
  resolveActiveTransport,
  resolveCurrentLoginUser,
  resolveModelPricing,
  type AgentModelConfig,
  type ResolvedModelPricing
} from "@/utils/agent-model-config";
import {
  buildAccountPromptContext,
  buildCompactLineageSlice,
  serializeDictionaryDetail,
  serializeModuleDetail,
  type AccountPromptContext
} from "@/utils/agent-account-context";
import { findMatchedDictionaries, findMatchedModules } from "@/utils/agent-account-matching";
import { buildDirectSystemPrompt, PAYLOAD_MARKER } from "@/utils/agent-prompts";
import {
  AGENT_SCHEMA_TOOLS,
  executeAccountSchemaTool,
  formatToolStageLabel,
  summarizeToolTraceResult
} from "@/utils/agent-schema-tools";
import {
  buildTurnUsage,
  normalizeRawUsage,
  type AgentCallUsage,
  type AgentTurnCostEstimate,
  type AgentTurnUsage
} from "@/utils/agent-usage";

export type AgentChatIntentScene =
  | "query"
  | "overview"
  | "verify"
  | "lineage"
  | "quick_patch"
  | "ambiguous_choice"
  | "linkage_plan"
  | "unsupported";

export interface AgentChoiceOption {
  id: string;
  label: string;
  description?: string;
  actions: AgentAction[];
}

export interface AgentToolTraceItem {
  id: string;
  round: number;
  toolName: string;
  label: string;
  summary: string;
  durationMs: number;
}

export interface AgentBackendStreamRequest {
  prompt: string;
  accountName: string;
  currentModuleName?: string;
  selectedName?: string;
  userName?: string;
  modelConfig?: AgentModelConfig;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  files: File[];
  account?: AccountDto;
  accountContext?: AccountPromptContext;
  lineageSummary?: {
    moduleCount: number;
    edgeCount: number;
    relatedEdges: Array<{
      kind: string;
      ownerModule: string;
      targetModule: string;
      targetPath: string;
      detail: string;
    }>;
  };
  signal?: AbortSignal;
  onToken?: (chunk: string) => void;
  onResetTokens?: () => void;
  onReasoningToken?: (chunk: string) => void;
  onStage?: (stage: string) => void;
  onToolTrace?: (trace: AgentToolTraceItem) => void;
  onActions?: (actions: AgentAction[]) => void;
}

export interface AgentBackendStreamResult {
  connected: boolean;
  transport: "backend" | "direct" | "unconfigured";
  scene: AgentChatIntentScene;
  replyText: string;
  actions: AgentAction[];
  choices?: AgentChoiceOption[];
  targetName?: string;
  warningText?: string;
  usage?: AgentTurnUsage;
  toolTraces?: AgentToolTraceItem[];
  reasoningText?: string;
  elapsedMs?: number;
}

export interface AgentVerifyFixProposal {
  id: string;
  afterValue: string;
  suggestion: string;
  actions: AgentAction[];
}

const KNOWN_ACTION_TYPES = new Set<AgentAction["type"]>([
  "add_catalog",
  "delete_catalog",
  "add_module",
  "update_module",
  "delete_module",
  "add_group",
  "update_group",
  "delete_group",
  "add_dictionary",
  "update_dictionary",
  "delete_dictionary",
  "add_dictionary_field",
  "update_dictionary_field",
  "delete_dictionary_field",
  "upsert_languages",
  "trim_whitespace",
  "rename_object",
  "add_field",
  "update_field",
  "delete_field",
  "upsert_fill",
  "delete_fill",
  "upsert_link",
  "delete_link",
  "upsert_query",
  "delete_query",
  "upsert_condition_rule",
  "delete_condition_rule"
]);

export function isAgentTransportAvailable(
  userName?: string | null,
  configOverride?: AgentModelConfig
): boolean {
  const cfg = configOverride ?? loadAgentModelConfig(userName);
  return resolveActiveTransport(cfg) !== "unconfigured";
}

interface StreamToolCallAccum {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

function sanitizeActions(raw: unknown): AgentAction[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is AgentAction => {
    if (!item || typeof item !== "object") return false;
    const type = (item as { type?: unknown }).type;
    return typeof type === "string" && KNOWN_ACTION_TYPES.has(type as AgentAction["type"]);
  });
}

function sanitizeChoices(raw: unknown): AgentChoiceOption[] | undefined {
  if (!Array.isArray(raw) || !raw.length) return undefined;
  const list: AgentChoiceOption[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== "object") continue;
    const label = typeof item.label === "string" ? item.label.trim() : "";
    const actions = sanitizeActions(item.actions);
    if (!label || !actions.length) continue;
    list.push({
      id: typeof item.id === "string" && item.id ? item.id : `choice-${i + 1}`,
      label,
      ...(typeof item.description === "string" && item.description
        ? { description: item.description.trim() }
        : {}),
      actions
    });
  }
  return list.length ? list : undefined;
}

function normalizeScene(
  rawScene: unknown,
  actions: AgentAction[],
  choices?: AgentChoiceOption[]
): AgentChatIntentScene {
  if (choices?.length) return "ambiguous_choice";
  if (
    rawScene === "query" ||
    rawScene === "overview" ||
    rawScene === "verify" ||
    rawScene === "lineage" ||
    rawScene === "quick_patch" ||
    rawScene === "ambiguous_choice" ||
    rawScene === "linkage_plan" ||
    rawScene === "unsupported"
  ) {
    if (actions.length && (rawScene === "query" || rawScene === "overview" || rawScene === "verify" || rawScene === "lineage")) {
      return "quick_patch";
    }
    return rawScene;
  }
  return actions.length ? "quick_patch" : "query";
}

function tryParseJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  try {
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        const sliced = JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
        return sliced && typeof sliced === "object" && !Array.isArray(sliced)
          ? (sliced as Record<string, unknown>)
          : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * 解析大模型输出（兼容 `自然语言 + ---AGENT_PAYLOAD--- + JSON`、fenced JSON 与纯 JSON）
 */
export function extractAgentEnvelope(rawText: string): {
  replyText: string;
  scene: AgentChatIntentScene;
  actions: AgentAction[];
  choices?: AgentChoiceOption[];
  targetName?: string;
} {
  const markerIdx = rawText.indexOf(PAYLOAD_MARKER);
  if (markerIdx >= 0) {
    const replyPart = rawText.slice(0, markerIdx).trim();
    const jsonPart = rawText.slice(markerIdx + PAYLOAD_MARKER.length).trim();
    const parsed = tryParseJsonObject(jsonPart);
    if (parsed) {
      const actions = sanitizeActions(parsed.actions);
      const choices = sanitizeChoices(parsed.choices);
      return {
        replyText:
          replyPart ||
          (typeof parsed.replyText === "string" ? parsed.replyText.trim() : ""),
        scene: normalizeScene(parsed.scene, actions, choices),
        actions,
        choices,
        ...(typeof parsed.targetName === "string" && parsed.targetName.trim()
          ? { targetName: parsed.targetName.trim() }
          : {})
      };
    }
    return {
      replyText: replyPart || rawText.trim(),
      scene: "query",
      actions: []
    };
  }

  // Fallback: pure JSON output without marker
  const directJson = tryParseJsonObject(rawText);
  if (directJson && ("scene" in directJson || "actions" in directJson || "choices" in directJson)) {
    const actions = sanitizeActions(directJson.actions);
    const choices = sanitizeChoices(directJson.choices);
    const replyText =
      typeof directJson.replyText === "string"
        ? directJson.replyText.trim()
        : typeof directJson.reply === "string"
          ? directJson.reply.trim()
          : "";
    return {
      replyText,
      scene: normalizeScene(directJson.scene, actions, choices),
      actions,
      choices
    };
  }

  // Fallback: trailing ```json ... ``` block
  const fenceMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```\s*$/i);
  if (fenceMatch) {
    const parsed = tryParseJsonObject(fenceMatch[1]);
    if (parsed && ("scene" in parsed || "actions" in parsed || "choices" in parsed)) {
      const actions = sanitizeActions(parsed.actions);
      const choices = sanitizeChoices(parsed.choices);
      const replyPart = rawText.slice(0, fenceMatch.index).trim();
      return {
        replyText:
          replyPart ||
          (typeof parsed.replyText === "string" ? parsed.replyText.trim() : ""),
        scene: normalizeScene(parsed.scene, actions, choices),
        actions,
        choices
      };
    }
  }

  return {
    replyText: rawText.trim(),
    scene: "query",
    actions: []
  };
}

interface ImageAttachmentInput {
  name: string;
  dataUrl: string;
}

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "gif"]);
const MAX_IMAGE_INPUT_BYTES = 4 * 1024 * 1024;
const MAX_IMAGE_INPUT_COUNT = 3;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function readAttachmentInputs(files: File[]): Promise<{
  textBlocks: string[];
  imageInputs: ImageAttachmentInput[];
  binaryNames: string[];
}> {
  const textBlocks: string[] = [];
  const imageInputs: ImageAttachmentInput[] = [];
  const binaryNames: string[] = [];
  for (const file of files) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (["txt", "md", "json", "csv"].includes(ext)) {
      try {
        const content = await file.text();
        textBlocks.push(
          `[附件 ${file.name}]\n${content.slice(0, 12000)}${content.length > 12000 ? "\n...(已截断)" : ""}`
        );
      } catch {
        binaryNames.push(file.name);
      }
    } else if (
      (file.type.startsWith("image/") || IMAGE_EXTS.has(ext)) &&
      file.size <= MAX_IMAGE_INPUT_BYTES &&
      imageInputs.length < MAX_IMAGE_INPUT_COUNT
    ) {
      try {
        const buf = await file.arrayBuffer();
        const mime =
          file.type && file.type.startsWith("image/")
            ? file.type
            : `image/${ext === "jpg" ? "jpeg" : ext || "png"}`;
        imageInputs.push({
          name: file.name,
          dataUrl: `data:${mime};base64,${arrayBufferToBase64(buf)}`
        });
      } catch {
        binaryNames.push(file.name);
      }
    } else {
      binaryNames.push(file.name);
    }
  }
  return { textBlocks, imageInputs, binaryNames };
}

export function buildDirectChatMessages(
  req: Pick<
    AgentBackendStreamRequest,
    | "prompt"
    | "accountName"
    | "currentModuleName"
    | "selectedName"
    | "history"
    | "accountContext"
    | "lineageSummary"
  >,
  textBlocks: string[] = [],
  imageInputs: ImageAttachmentInput[] = []
): Array<Record<string, unknown>> {
  const ctx = req.accountContext;
  const staticIndex = ctx
    ? ctx.staticBaseline ?? {
        accountName: ctx.accountName,
        enabledLanguages: ctx.enabledLanguages,
        ...(ctx.catalogs?.length ? { catalogs: ctx.catalogs } : {}),
        dictionaries: ctx.dictionaries,
        modulesSummary: ctx.modulesSummary
      }
    : {
        accountName: req.accountName,
        currentModuleName: req.currentModuleName,
        selectedName: req.selectedName
      };

  // 将规则指令 + 账套会话基线静态索引放在 system 前缀，同一会话内即使发生增改删也保持字节一致以锁定 Prompt Cache；
  // 增量变更、当前打开/命中的稀疏详情放在末条 user 消息中，使每次请求既同步最新结构又不击穿系统缓存。
  const systemContent = `${buildDirectSystemPrompt()}\n\n【账套静态全局索引 JSON】\n${JSON.stringify(staticIndex)}`;

  const focusContext = ctx
    ? {
        currentModule: ctx.currentModule,
        ...(ctx.matchedModules.length ? { matchedModules: ctx.matchedModules } : {}),
        ...(ctx.matchedDictionaries?.length
          ? { matchedDictionaries: ctx.matchedDictionaries }
          : {}),
        selection: ctx.selection
      }
    : {
        currentModuleName: req.currentModuleName || null,
        selectedName: req.selectedName || null
      };

  const userContentParts = [
    `当前需求：${req.prompt || "请分析当前上下文"}`,
    ...(textBlocks.length ? ["\n附带文本内容：\n" + textBlocks.join("\n\n")] : []),
    ...(imageInputs.length
      ? [`\n附带截图（共 ${imageInputs.length} 张）：${imageInputs.map(i => i.name).join("、")}`]
      : []),
    ...(ctx?.staticDelta
      ? [`\n当前会话以来账套增量变更（相对系统基线）JSON：\n${JSON.stringify(ctx.staticDelta)}`]
      : []),
    `\n当前焦点上下文 JSON：\n${JSON.stringify(focusContext)}`,
    ...(req.lineageSummary?.relatedEdges?.length
      ? [`\n当前焦点关联引用摘要：\n${JSON.stringify(req.lineageSummary)}`]
      : [])
  ];
  const userText = userContentParts.join("\n");
  const finalUserContent: string | Array<Record<string, unknown>> = imageInputs.length
    ? [
        { type: "text", text: userText },
        ...imageInputs.map(img => ({
          type: "image_url",
          image_url: { url: img.dataUrl }
        }))
      ]
    : userText;

  return [
    { role: "system", content: systemContent },
    ...(req.history || []).slice(-6),
    { role: "user", content: finalUserContent }
  ];
}

const MAX_TOOL_ROUNDS = 12;
const MAX_TOOL_CONTEXT_CHARS = 180_000;
const MAX_REPAIR_ROUNDS = 1;
const REPAIRABLE_PREFLIGHT_CODES = new Set([
  "TARGET_NOT_FOUND",
  "INVALID_CONTRACT",
  "DUPLICATE_NAME_OR_TABLE",
  "INVALID_EDITOR_FOR_TYPE",
  "CIRCULAR_FORMULA_DEPENDENCY"
]);

const DSML_PREFIX_RE = /<[|｜]DSML[|｜]/i;
const DSML_CALLS_BLOCK_RE =
  /<[|｜]DSML[|｜](?:function_)?calls\b[^>]*>[\s\S]*?(?:<\/[|｜]DSML[|｜](?:function_)?calls>|$)/gi;
const DSML_INVOKE_BLOCK_RE =
  /<[|｜]DSML[|｜]invoke\b[^>]*name\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/[|｜]DSML[|｜]invoke>/gi;
const DSML_PARAM_BLOCK_RE =
  /<[|｜]DSML[|｜]parameter\b([^>]*)>([\s\S]*?)<\/[|｜]DSML[|｜]parameter>/gi;
const DSML_TAG_RE = /<\/?[|｜]DSML[|｜][^>]*>/gi;

/**
 * 解析模型意外以文本形式输出的 DSML 工具调用，兼容半角 `|` 与全角 `｜`
 */
export function parseDsmlToolCalls(rawText: string): StreamToolCallAccum[] {
  if (!DSML_PREFIX_RE.test(rawText)) return [];
  const calls: StreamToolCallAccum[] = [];
  DSML_INVOKE_BLOCK_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = DSML_INVOKE_BLOCK_RE.exec(rawText)) !== null) {
    const fnName = (match[1] || "").trim();
    const body = match[2] || "";
    if (!fnName) continue;
    const args: Record<string, unknown> = {};
    DSML_PARAM_BLOCK_RE.lastIndex = 0;
    let pMatch: RegExpExecArray | null;
    while ((pMatch = DSML_PARAM_BLOCK_RE.exec(body)) !== null) {
      const attrs = pMatch[1] || "";
      const pNameMatch = attrs.match(/\bname\s*=\s*["']([^"']+)["']/i);
      const pName = pNameMatch?.[1]?.trim();
      if (!pName) continue;
      const isStringMatch = attrs.match(/\bstring\s*=\s*["'](true|false)["']/i);
      const rawVal = pMatch[2] ?? "";
      if (isStringMatch?.[1]?.toLowerCase() === "false") {
        const trimmed = rawVal.trim();
        try {
          args[pName] = JSON.parse(trimmed);
        } catch {
          args[pName] = trimmed;
        }
      } else {
        args[pName] = rawVal;
      }
    }
    calls.push({
      id: `dsml_${Date.now()}_${idx++}`,
      type: "function",
      function: {
        name: fnName,
        arguments: JSON.stringify(args)
      }
    });
  }
  return calls;
}

/**
 * 剥离文本中残留的 DSML 工具调用片段，避免原始内部标签上屏
 */
export function stripDsmlMarkup(rawText: string): string {
  if (!DSML_PREFIX_RE.test(rawText)) return rawText;
  return rawText
    .replace(DSML_CALLS_BLOCK_RE, "")
    .replace(/<[|｜]DSML[|｜]invoke\b[\s\S]*?(?:<\/[|｜]DSML[|｜]invoke>|$)/gi, "")
    .replace(DSML_TAG_RE, "")
    .trim();
}

function estimateMessagesChars(messages: Array<Record<string, unknown>>): number {
  let total = 0;
  for (const m of messages) {
    const c = m.content;
    if (typeof c === "string") total += c.length;
    else if (c) total += JSON.stringify(c).length;
    if (Array.isArray(m.tool_calls)) {
      total += JSON.stringify(m.tool_calls).length;
    }
  }
  return total;
}

function buildPreflightRepairPrompt(pf: PreflightResult): string {
  const repairable = pf.blockedItems.filter(b => REPAIRABLE_PREFLIGHT_CODES.has(b.code));
  const blockedOther = pf.blockedItems.filter(b => !REPAIRABLE_PREFLIGHT_CODES.has(b.code));
  const lines: string[] = [
    "你刚才生成的变更动作在本地预检中未完全通过，请核实并输出修正后的完整回复与 ---AGENT_PAYLOAD--- JSON："
  ];
  if (repairable.length) {
    lines.push("【可修正的参数/目标拦截】");
    for (const blk of repairable) {
      lines.push(
        `- 第 ${blk.actionIndex + 1} 条 (${blk.actionType} · ${blk.targetPath || "无路径"}) [${blk.code}]：${blk.reason}（建议：${blk.suggestion}）`
      );
    }
  }
  if (pf.verifyDiff?.newErrors?.length) {
    lines.push("【预计新增账套校验报错】");
    for (const err of pf.verifyDiff.newErrors.slice(0, 8)) {
      lines.push(`- ${err.path}：${err.msg}${err.value ? `（值：${err.value}）` : ""}`);
    }
  }
  if (blockedOther.length) {
    lines.push("【模型红线拦截（如需调整请遵守或转 linkage_plan 提示）】");
    for (const blk of blockedOther) {
      lines.push(`- ${blk.targetPath || blk.actionType}：${blk.reason}`);
    }
  }
  lines.push(
    "如有字段名/字段集/字典字段不确定，请先调用 get_module_detail 或 search_schema 确认后再输出修正后的方案。"
  );
  return lines.join("\n");
}

async function streamDirectOpenAIChat(
  req: AgentBackendStreamRequest,
  config: AgentModelConfig
): Promise<AgentBackendStreamResult> {
  const baseUrl = normalizeBaseUrl(config.baseUrl);
  const endpoint = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const { textBlocks, imageInputs, binaryNames } = await readAttachmentInputs(req.files);
  let warningText = binaryNames.length
    ? `当前暂不支持直接解析此类附件（${binaryNames.join("、")}），本次仅结合文本指令与账套结构进行分析。`
    : undefined;

  const conversationMessages: Array<Record<string, unknown>> = buildDirectChatMessages(
    req,
    textBlocks,
    imageInputs
  );
  let hasVisionMessages = imageInputs.length > 0;

  const startedAt = performance.now();
  const modelName = config.modelName.trim();
  const providerLabel = inferModelProviderLabel(config.baseUrl, modelName, "direct");
  let allowIncludeUsage = true;
  let allowTools = Boolean(req.account);
  const turnCalls: AgentCallUsage[] = [];
  const reasoningParts: string[] = [];
  let finalRawText = "";

  const downgradeVisionToTextOnly = () => {
    if (!hasVisionMessages) return false;
    hasVisionMessages = false;
    for (const msg of conversationMessages) {
      if (msg.role === "user" && Array.isArray(msg.content)) {
        const textPart = msg.content.find(
          (p): p is { type: string; text?: string } =>
            Boolean(p && typeof p === "object" && (p as { type?: string }).type === "text")
        );
        msg.content = textPart?.text || req.prompt || "请分析当前上下文";
      }
    }
    const notice = "当前模型暂不支持直接识别图片，本次已降级为仅结合文本指令与账套结构分析。";
    warningText = warningText ? `${warningText}\n${notice}` : notice;
    return true;
  };

  const runSingleRound = async (
    toolMode: "auto" | "none" | "omit",
    canRecoverDsml: boolean
  ) => {
    const roundStartedAt = performance.now();
    req.onStage?.(turnCalls.length === 0 ? "正在连接模型服务" : "正在整合查询结果并思考");

    const doRequest = async (withUsage: boolean, mode: "auto" | "none" | "omit") =>
      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey.trim()}`
        },
        body: JSON.stringify({
          model: modelName,
          messages: conversationMessages,
          stream: true,
          ...(withUsage ? { stream_options: { include_usage: true } } : {}),
          ...(mode === "auto"
            ? { tools: AGENT_SCHEMA_TOOLS, tool_choice: "auto" }
            : mode === "none"
              ? { tools: AGENT_SCHEMA_TOOLS, tool_choice: "none" }
              : {}),
          temperature: 0.15
        }),
        signal: req.signal
      });

    let activeMode = toolMode;
    let response = await doRequest(allowIncludeUsage, activeMode);
    if (!response.ok && (response.status === 400 || response.status === 422)) {
      const errPreview = await response.clone().text().catch(() => "");
      if (allowIncludeUsage && /stream_options|include_usage/i.test(errPreview)) {
        allowIncludeUsage = false;
        response = await doRequest(false, activeMode);
      }
      if (
        !response.ok &&
        hasVisionMessages &&
        (response.status === 400 || response.status === 422)
      ) {
        const errVision = await response.clone().text().catch(() => "");
        if (/image|vision|multimodal|content.*string|image_url/i.test(errVision) && downgradeVisionToTextOnly()) {
          response = await doRequest(allowIncludeUsage, activeMode);
        }
      }
      if (
        !response.ok &&
        activeMode !== "omit" &&
        (response.status === 400 || response.status === 422)
      ) {
        const errPreview2 = await response.clone().text().catch(() => "");
        if (/tool|function/i.test(errPreview2)) {
          if (activeMode === "auto") allowTools = false;
          activeMode = "omit";
          response = await doRequest(allowIncludeUsage, "omit");
        }
      }
    }

    if (!response.ok || !response.body) {
      let detail = "";
      try {
        const errJson = (await response.json()) as {
          error?: { message?: string };
          message?: string;
        };
        detail = errJson?.error?.message || errJson?.message || "";
      } catch {
        detail = await response.text().catch(() => "");
      }
      throw new Error(
        `模型服务调用失败 (${response.status})${detail ? `：${detail.slice(0, 140)}` : ""}`
      );
    }

    req.onStage?.(
      turnCalls.length === 0 ? "已建立连接，等待模型首字响应" : "正在继续生成最终方案"
    );

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let sseBuffer = "";
    let fullRawText = "";
    let roundReasoning = "";
    let emittedLength = 0;
    let markerDetected = false;
    let dsmlDetected = false;
    let pureJsonMode = false;
    let reasoningStarted = false;
    let contentStarted = false;
    let toolCallDetected = false;
    let rawUsageChunk: unknown = null;
    const toolCallsMap = new Map<number, StreamToolCallAccum>();

    const flushSafeTokens = (finalFlush = false) => {
      if (toolCallDetected || markerDetected || dsmlDetected || pureJsonMode) return;
      const trimmedStart = fullRawText.trimStart();
      if (trimmedStart.startsWith("{") || trimmedStart.startsWith("```json")) {
        pureJsonMode = true;
        return;
      }
      const dsmlIdx = fullRawText.search(DSML_PREFIX_RE);
      if (dsmlIdx >= 0) {
        dsmlDetected = true;
        const beforeDsml = fullRawText.slice(emittedLength, dsmlIdx);
        if (beforeDsml) {
          req.onToken?.(beforeDsml);
          emittedLength = dsmlIdx;
        }
        return;
      }
      const markerIdx = fullRawText.indexOf(PAYLOAD_MARKER);
      if (markerIdx >= 0) {
        markerDetected = true;
        req.onStage?.("正在解析结构化账套方案");
        const beforeMarker = fullRawText.slice(emittedLength, markerIdx);
        if (beforeMarker) {
          req.onToken?.(beforeMarker);
          emittedLength = markerIdx;
        }
        return;
      }
      const tailReserve = Math.max(PAYLOAD_MARKER.length, 18);
      const safeEnd = finalFlush
        ? fullRawText.length
        : Math.max(emittedLength, fullRawText.length - tailReserve);
      if (safeEnd > emittedLength) {
        const delta = fullRawText.slice(emittedLength, safeEnd);
        emittedLength = safeEnd;
        if (delta) req.onToken?.(delta);
      }
    };

    let sawCompletion = false;
    let interrupted = false;
    stream: while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      sseBuffer += decoder.decode(value, { stream: true });
      const lines = sseBuffer.split(/\r?\n/);
      sseBuffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const dataStr = line.slice(5).trim();
        if (!dataStr) continue;
        if (dataStr === "[DONE]") {
          sawCompletion = true;
          await reader.cancel().catch(() => {});
          break stream;
        }
        try {
          const chunk = JSON.parse(dataStr) as {
            choices?: Array<{
              finish_reason?: string | null;
              delta?: {
                content?: string;
                reasoning_content?: string;
                reasoning?: string;
                tool_calls?: Array<{
                  index?: number;
                  id?: string;
                  type?: string;
                  function?: { name?: string; arguments?: string };
                }>;
              };
              message?: {
                content?: string;
                reasoning_content?: string;
                tool_calls?: Array<{
                  id?: string;
                  type?: string;
                  function?: { name?: string; arguments?: string };
                }>;
              };
            }>;
            usage?: Record<string, unknown>;
            error?: { message?: string };
          };
          if (chunk.error?.message) {
            throw new Error(chunk.error.message);
          }
          const finishReason = chunk.choices?.[0]?.finish_reason;
          interrupted ||= finishReason === "length" || finishReason === "content_filter";
          sawCompletion ||= finishReason === "stop" || finishReason === "tool_calls" ||
            finishReason === "function_call" || Boolean(chunk.choices?.[0]?.message);
          if (chunk.usage && typeof chunk.usage === "object") {
            rawUsageChunk = chunk.usage;
          }
          const deltaToolCalls = chunk.choices?.[0]?.delta?.tool_calls;
          if (Array.isArray(deltaToolCalls) && deltaToolCalls.length) {
            if (!toolCallDetected) {
              toolCallDetected = true;
              if (emittedLength > 0) req.onResetTokens?.();
            }
            for (let i = 0; i < deltaToolCalls.length; i++) {
              const tc = deltaToolCalls[i];
              const idx = tc.index ?? i;
              const existing = toolCallsMap.get(idx) ?? {
                id: tc.id || `call_${idx}_${Date.now()}`,
                type: "function" as const,
                function: { name: "", arguments: "" }
              };
              if (tc.id) existing.id = tc.id;
              if (tc.function?.name) existing.function.name += tc.function.name;
              if (tc.function?.arguments) {
                existing.function.arguments += tc.function.arguments;
              }
              toolCallsMap.set(idx, existing);
            }
          }
          const msgToolCalls = chunk.choices?.[0]?.message?.tool_calls;
          if (Array.isArray(msgToolCalls) && msgToolCalls.length && !toolCallsMap.size) {
            toolCallDetected = true;
            if (emittedLength > 0) req.onResetTokens?.();
            msgToolCalls.forEach((tc, idx) => {
              toolCallsMap.set(idx, {
                id: tc.id || `call_${idx}_${Date.now()}`,
                type: "function",
                function: {
                  name: tc.function?.name || "",
                  arguments: tc.function?.arguments || ""
                }
              });
            });
          }

          const reasoningDelta =
            chunk.choices?.[0]?.delta?.reasoning_content ??
            chunk.choices?.[0]?.delta?.reasoning ??
            chunk.choices?.[0]?.message?.reasoning_content ??
            "";
          if (reasoningDelta) {
            if (!reasoningStarted) {
              reasoningStarted = true;
              req.onStage?.("模型深度思考中");
            }
            roundReasoning += reasoningDelta;
            req.onReasoningToken?.(reasoningDelta);
          }
          const delta =
            chunk.choices?.[0]?.delta?.content ??
            chunk.choices?.[0]?.message?.content ??
            "";
          if (delta) {
            fullRawText += delta;
            if (!toolCallDetected) {
              if (!contentStarted) {
                contentStarted = true;
                req.onStage?.("正在生成分析与执行方案");
              }
              flushSafeTokens(false);
            }
          }
        } catch (err) {
          if (err instanceof Error && !err.message.includes("JSON")) {
            throw err;
          }
        }
      }
    }
    if (!sawCompletion || interrupted) throw new Error("模型响应未完整结束，本轮变更未执行");

    const roundCalls = [...toolCallsMap.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([, v]) => v)
      .filter(tc => Boolean(tc.function.name));

    let hadRawDsml = false;
    if (!roundCalls.length && DSML_PREFIX_RE.test(fullRawText)) {
      hadRawDsml = true;
      const recovered = canRecoverDsml ? parseDsmlToolCalls(fullRawText) : [];
      const stripped = stripDsmlMarkup(fullRawText);
      fullRawText = stripped;
      if (recovered.length) {
        roundCalls.push(...recovered);
        if (emittedLength > 0) req.onResetTokens?.();
      } else if (emittedLength > stripped.length) {
        req.onResetTokens?.();
        if (stripped) req.onToken?.(stripped);
      }
    } else if (!roundCalls.length) {
      flushSafeTokens(true);
    }

    const roundDurationMs = Math.round(performance.now() - roundStartedAt);
    const callUsage = normalizeRawUsage(rawUsageChunk, {
      provider: providerLabel,
      model: modelName,
      durationMs: roundDurationMs
    });
    if (callUsage) turnCalls.push(callUsage);
    if (roundReasoning.trim()) reasoningParts.push(roundReasoning.trim());

    return { fullRawText, toolCalls: roundCalls, hadRawDsml };
  };

  let toolRounds = 0;
  let repairAttempts = 0;
  let convergenceInjected = false;
  let forcedFallbackUsed = false;
  const collectedToolTraces: AgentToolTraceItem[] = [];
  const maxLoopSteps = MAX_TOOL_ROUNDS + MAX_REPAIR_ROUNDS + 4;

  for (let step = 0; step < maxLoopSteps; step++) {
    const contextChars = estimateMessagesChars(conversationMessages);
    const budgetExceeded = contextChars >= MAX_TOOL_CONTEXT_CHARS;
    const canCallToolsThisRound =
      allowTools &&
      Boolean(req.account) &&
      toolRounds < MAX_TOOL_ROUNDS &&
      !budgetExceeded &&
      !forcedFallbackUsed;

    if (!canCallToolsThisRound && toolRounds > 0 && !convergenceInjected) {
      convergenceInjected = true;
      const reasonLabel = budgetExceeded ? "当前上下文体积已接近上限" : `只读查询轮次已达 ${MAX_TOOL_ROUNDS} 轮上限`;
      conversationMessages.push({
        role: "user",
        content: `系统提示：${reasonLabel}。从本轮起严禁再调用任何工具或输出 DSML/XML 调用标签，请立即基于目前已掌握的信息直接向用户输出清晰完整的中文分析与结论（如有尚未展开的模块，简明提示即可）。`
      });
    }

    const toolMode: "auto" | "none" | "omit" = canCallToolsThisRound
      ? "auto"
      : allowTools && toolRounds > 0 && !forcedFallbackUsed
        ? "none"
        : "omit";

    const roundRes = await runSingleRound(toolMode, canCallToolsThisRound);

    if (roundRes.toolCalls.length && req.account && canCallToolsThisRound) {
      toolRounds++;
      conversationMessages.push({
        role: "assistant",
        content: roundRes.fullRawText.trim() || null,
        tool_calls: roundRes.toolCalls
      });
      for (const tc of roundRes.toolCalls) {
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = tc.function.arguments
            ? (JSON.parse(tc.function.arguments) as Record<string, unknown>)
            : {};
        } catch {
          parsedArgs = {};
        }
        const toolLabel = formatToolStageLabel(tc.function.name, parsedArgs);
        req.onStage?.(toolLabel);
        const toolStartedAt = performance.now();
        const result = executeAccountSchemaTool(req.account, tc.function.name, parsedArgs);
        const toolDurationMs = Math.max(1, Math.round(performance.now() - toolStartedAt));
        const traceItem: AgentToolTraceItem = {
          id: tc.id,
          round: toolRounds,
          toolName: tc.function.name,
          label: toolLabel,
          summary: summarizeToolTraceResult(tc.function.name, parsedArgs, result),
          durationMs: toolDurationMs
        };
        collectedToolTraces.push(traceItem);
        req.onToolTrace?.(traceItem);
        conversationMessages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(result)
        });
      }
      if (reasoningParts.length) {
        req.onReasoningToken?.("\n");
      }
      continue;
    }

    // 兜底：若模型在禁用工具轮仍吐出了原始 DSML 且剥离后正文为空，用无 tools 的干净收尾再试 1 次
    if (roundRes.hadRawDsml && !roundRes.fullRawText.trim() && !forcedFallbackUsed) {
      forcedFallbackUsed = true;
      req.onStage?.("正在整理最终分析结果");
      req.onResetTokens?.();
      conversationMessages.push(
        { role: "assistant", content: "已整理前面获取的账套核对结果。" },
        {
          role: "user",
          content:
            "系统提示：请不要输出任何工具调用或 XML/DSML 标签，直接用中文向用户输出可读的总结、排查结果与下一步建议。"
        }
      );
      continue;
    }

    if (req.account && repairAttempts < MAX_REPAIR_ROUNDS) {
      const candidate = extractAgentEnvelope(roundRes.fullRawText);
      if (candidate.actions.length) {
        const pf = preflightAgentActions(req.account, candidate.actions);
        const repairable = pf.blockedItems.filter(b =>
          REPAIRABLE_PREFLIGHT_CODES.has(b.code)
        );
        const newErrors = pf.verifyDiff?.newErrors ?? [];
        if (!pf.blockedItems.some(b => b.code === "AMBIGUOUS_TARGET") && (repairable.length > 0 || newErrors.length > 0)) {
          repairAttempts++;
          req.onStage?.("预检发现参数或校验问题，AI 自动修正中");
          req.onResetTokens?.();
          conversationMessages.push(
            { role: "assistant", content: roundRes.fullRawText },
            { role: "user", content: buildPreflightRepairPrompt(pf) }
          );
          if (reasoningParts.length) {
            req.onReasoningToken?.("\n");
          }
          continue;
        }
      }
    }

    finalRawText =
      roundRes.fullRawText.trim() ||
      (roundRes.hadRawDsml
        ? "本轮查询未能完成。请指定当前账套中的具体模块或缩小查询范围后重试。"
        : "");
    break;
  }

  const elapsedMs = Math.round(performance.now() - startedAt);
  const parsed = extractAgentEnvelope(finalRawText);
  if (parsed.actions.length) {
    req.onActions?.(parsed.actions);
  }

  const usage = buildTurnUsage(turnCalls, resolveModelPricing(config, modelName));
  const combinedReasoning = reasoningParts.join("\n").trim();

  return {
    connected: true,
    transport: "direct",
    scene: parsed.scene,
    replyText: parsed.replyText,
    actions: parsed.actions,
    choices: parsed.choices,
    targetName: parsed.targetName,
    warningText,
    usage,
    ...(collectedToolTraces.length ? { toolTraces: collectedToolTraces } : {}),
    ...(combinedReasoning ? { reasoningText: combinedReasoning } : {}),
    elapsedMs
  };
}

async function streamBackendAgentChat(
  req: AgentBackendStreamRequest
): Promise<AgentBackendStreamResult> {
  const form = new FormData();
  form.append(
    "payload",
    JSON.stringify({
      prompt: req.prompt,
      accountName: req.accountName,
      currentModuleName: req.currentModuleName || "",
      selectedName: req.selectedName || "",
      history: req.history ?? [],
      accountContext: req.accountContext ?? null,
      lineageSummary: req.lineageSummary ?? null
    })
  );
  for (const file of req.files) {
    form.append("files", file, file.name);
  }

  const startedAt = performance.now();
  req.onStage?.("正在连接智能服务");
  const response = await agentFetch("/chat/stream", {
    method: "POST",
    headers: { Accept: "text/event-stream" },
    body: form,
    signal: req.signal
  });
  if (!response.body || !response.headers.get("Content-Type")?.includes("text/event-stream")) {
    throw new Error("智能体服务未返回事件流");
  }

  req.onStage?.("已建立连接，等待模型首字响应");
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let replyText = "";
  let reasoningText = "";
  let scene: AgentChatIntentScene = "query";
  let targetName: string | undefined;
  const collectedActions: AgentAction[] = [];
  let collectedChoices: AgentChoiceOption[] | undefined;
  const toolTraces: AgentToolTraceItem[] = [];
  const backendCalls: AgentCallUsage[] = [];

  let backendCostEstimate: AgentTurnCostEstimate | null = null;
  let backendPricing: ResolvedModelPricing | null = null;

  try {
    stream: while (true) {
      const { done, value } = await reader.read();
      if (done) throw new Error("智能体响应提前结束，本轮变更未执行");
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? "";

      for (const frame of frames) {
        const dataLines = frame
          .split(/\r?\n/)
          .filter(line => line.startsWith("data:"))
          .map(line => line.slice(5).trim());
        if (!dataLines.length) continue;
        const raw = dataLines.join("\n");
        if (raw === "[DONE]") break stream;
        const event = JSON.parse(raw) as {
          type?: "text" | "reasoning" | "stage" | "usage" | "actions" | "choices" | "scene" | "tool_call" | "error";
          content?: string;
          stage?: string;
          provider?: string;
          model?: string;
          durationMs?: number;
          usage?: Record<string, unknown>;
          costEstimate?: AgentTurnCostEstimate;
          pricing?: ResolvedModelPricing;
          scene?: AgentChatIntentScene;
          targetName?: string;
          actions?: AgentAction[];
          choices?: AgentChoiceOption[];
          message?: string;
          runId?: string;
          toolCallId?: string;
          name?: string;
          arguments?: Record<string, unknown>;
          round?: number;
        };
        if (event.type === "stage" && (event.stage || event.content)) {
          req.onStage?.(event.stage || event.content || "");
        } else if (event.type === "reasoning" && event.content) {
          reasoningText += event.content;
          req.onReasoningToken?.(event.content);
        } else if (event.type === "text" && event.content) {
          replyText += event.content;
          req.onToken?.(event.content);
        } else if (event.type === "usage") {
          if (event.costEstimate) backendCostEstimate = event.costEstimate;
          if (event.pricing) backendPricing = event.pricing;
          if (event.usage) {
            const normalized = normalizeRawUsage(event.usage, {
              provider: event.provider || "后端托管",
              model: event.model || "系统默认模型",
              durationMs: event.durationMs
            });
            if (normalized) backendCalls.push(normalized);
          }
        } else if (event.type === "actions" && Array.isArray(event.actions)) {
          const valid = sanitizeActions(event.actions);
          collectedActions.push(...valid);
        } else if (event.type === "choices" && Array.isArray(event.choices)) {
          collectedChoices = sanitizeChoices(event.choices);
        } else if (event.type === "scene" && event.scene) {
          scene = event.scene;
          targetName = event.targetName;
        } else if (event.type === "tool_call") {
          const { name, runId, toolCallId } = event;
          const args = event.arguments ?? {};
          if (!name || !runId || !toolCallId || typeof args !== "object" || Array.isArray(args)) {
            throw new Error("智能体服务返回了无效的工具调用");
          }
          req.signal?.throwIfAborted();
          const label = formatToolStageLabel(name, args);
          req.onStage?.(label);
          const toolStartedAt = performance.now();
          const result = req.account
            ? executeAccountSchemaTool(req.account, name, args)
            : { error: "当前会话没有可查询的账套" };
          const trace = {
            id: toolCallId,
            round: event.round ?? toolTraces.length + 1,
            toolName: name,
            label,
            summary: summarizeToolTraceResult(name, args, result),
            durationMs: Math.max(1, Math.round(performance.now() - toolStartedAt))
          };
          toolTraces.push(trace);
          req.onToolTrace?.(trace);
          await agentJson("/chat/tool-result", "POST", { runId, toolCallId, result }, req.signal);
        } else if (event.type === "error") {
          throw new Error(event.message || "流式处理中断");
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }

  const elapsedMs = Math.round(performance.now() - startedAt);
  req.signal?.throwIfAborted();
  if (collectedActions.length) req.onActions?.(collectedActions);
  let usage = buildTurnUsage(backendCalls, backendPricing);
  if (usage && backendCostEstimate) {
    usage = { ...usage, costEstimate: backendCostEstimate };
  }

  return {
    connected: true,
    transport: "backend",
    scene: normalizeScene(scene, collectedActions, collectedChoices),
    replyText,
    actions: collectedActions,
    choices: collectedChoices,
    targetName,
    toolTraces,
    usage,
    ...(reasoningText.trim() ? { reasoningText: reasoningText.trim() } : {}),
    elapsedMs
  };
}

/**
 * 统一 AI 流式对话与建模入口（支持后端一键切换 & 未接后端时直连火山方舟/OpenAI 兼容服务）
 */
export async function sendAgentChatStream(
  req: AgentBackendStreamRequest
): Promise<AgentBackendStreamResult> {
  const loginUser = req.userName ?? resolveCurrentLoginUser();
  const config = req.modelConfig ?? loadAgentModelConfig(loginUser);
  const transport = resolveActiveTransport(config);

  if (transport === "unconfigured") {
    return {
      connected: false,
      transport: "unconfigured",
      scene: "unsupported",
      replyText: "",
      actions: []
    };
  }
  if (transport === "backend") {
    return streamBackendAgentChat(req);
  }
  return streamDirectOpenAIChat(req, config);
}

/**
 * 校验错误 AI 修复建议请求：支持后端 /agent/verify-fix 与直连模型接口自动生成结构化替换方案
 */
export async function requestVerifyFixProposals(
  issues: VerifyFixPreviewItem[],
  account: AccountDto,
  options?: {
    userName?: string;
    modelConfig?: AgentModelConfig;
    onUsage?: (usage: AgentTurnUsage) => void;
  }
): Promise<AgentVerifyFixProposal[]> {
  if (!issues.length) return [];
  const loginUser = options?.userName ?? resolveCurrentLoginUser();
  const config = options?.modelConfig ?? loadAgentModelConfig(loginUser);
  const transport = resolveActiveTransport(config);

  if (transport === "unconfigured") {
    return [];
  }

  const rawAcc = toRaw(account);
  const issueCorpus = issues
    .map(i => [i.path, i.value, i.msg].filter(Boolean).join(" "))
    .join("\n");
  const context = buildAccountPromptContext(account, null, null, {
    prompt: issueCorpus
  });

  // 按校验路径精确展开报错涉及的模块和字典。
  const pathHeads = new Set(
    issues.map(i => (i.path || "").split(".")[0]?.trim()).filter(Boolean)
  );
  const matchedModSet = new Set<ModuleInfoDto>();
  for (const mod of findMatchedModules(account, null, issueCorpus)) {
    matchedModSet.add(mod);
  }
  for (const cat of rawAcc.catalogs || []) {
    for (const mod of cat.modules || []) {
      if (pathHeads.has(mod.name) || (mod.table_name && pathHeads.has(mod.table_name))) {
        matchedModSet.add(mod);
      }
    }
  }
  const matchedDictSet = new Set<DictionariesInfoDto>(
    findMatchedDictionaries(account, issueCorpus)
  );
  for (const dict of rawAcc.dictionaries || []) {
    if (pathHeads.has(dict.name) || (dict.table_name && pathHeads.has(dict.table_name))) {
      matchedDictSet.add(dict);
    }
  }

  const contextModules = [...matchedModSet].map(m =>
    serializeModuleDetail(m, { full: true })
  );
  const contextDictionaries = [...matchedDictSet].map(d =>
    serializeDictionaryDetail(d, { full: true })
  );

  if (transport === "backend") {
    const result = await agentJson<{ proposals: AgentVerifyFixProposal[]; usage?: AgentTurnUsage }>("/verify-fix", "POST", {
      accountName: account.name,
      issues,
      lineage: buildCompactLineageSlice(account, null, issueCorpus),
      accountContext: context,
      contextModules,
      contextDictionaries
    });
    if (!Array.isArray(result?.proposals)) throw new Error("智能体服务返回了无效的修复方案");
    if (Array.isArray(result.usage?.calls)) options?.onUsage?.(result.usage);
    return normalizeVerifyFixProposals(result.proposals);
  }

  const baseUrl = normalizeBaseUrl(config.baseUrl);
  const endpoint = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const messages: Array<Record<string, unknown>> = [
    {
      role: "system",
      content:
        '你是账套校验修复助手。根据报错列表与当前账套上下文（必要时可先调用只读工具 search_schema / get_module_detail / get_dictionary_detail / get_lineage 核实目标字段与字典结构，严禁臆造字段名），输出严格 JSON 数组（不要 markdown 包裹），每项结构为 {"id":"原问题id","afterValue":"修复后值描述","suggestion":"简短中文建议","actions":[AgentAction...]}；仅输出有把握修复的条目。'
    },
    {
      role: "user",
      content: JSON.stringify({
        issues: issues.map(i => ({
          id: i.id,
          type: i.objType,
          path: i.path,
          value: i.value,
          msg: i.msg
        })),
        contextModules,
        contextDictionaries,
        modulesSummary: context.modulesSummary,
        dictionaries: context.dictionaries
      })
    }
  ];

  const modelName = config.modelName.trim();
  const providerLabel = inferModelProviderLabel(
    config.baseUrl,
    modelName,
    "direct"
  );
  let allowTools = true;
  const verifyCalls: AgentCallUsage[] = [];
  let finalContent = "[]";

  for (let round = 0; round <= 3; round++) {
    const roundStartedAt = performance.now();
    const useToolsThisRound = allowTools && round < 3;
    const doVerifyRequest = async (withTools: boolean) =>
      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey.trim()}`
        },
        body: JSON.stringify({
          model: modelName,
          temperature: 0.1,
          messages,
          ...(withTools ? { tools: AGENT_SCHEMA_TOOLS, tool_choice: "auto" } : {})
        })
      });

    let response = await doVerifyRequest(useToolsThisRound);
    if (
      !response.ok &&
      useToolsThisRound &&
      (response.status === 400 || response.status === 422)
    ) {
      const errText = await response.clone().text().catch(() => "");
      if (/tool|function/i.test(errText)) {
        allowTools = false;
        response = await doVerifyRequest(false);
      }
    }
    if (!response.ok) {
      throw new Error(`获取智能修复建议失败 (${response.status})`);
    }
    const data = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: string;
          tool_calls?: StreamToolCallAccum[];
        };
      }>;
      usage?: Record<string, unknown>;
    };
    const roundElapsedMs = Math.round(performance.now() - roundStartedAt);
    const callUsage = normalizeRawUsage(data.usage, {
      provider: providerLabel,
      model: modelName,
      durationMs: roundElapsedMs
    });
    if (callUsage) verifyCalls.push(callUsage);

    const msgObj = data.choices?.[0]?.message;
    const toolCalls = msgObj?.tool_calls;
    if (Array.isArray(toolCalls) && toolCalls.length && useToolsThisRound) {
      messages.push({
        role: "assistant",
        content: msgObj?.content?.trim() || null,
        tool_calls: toolCalls
      });
      for (const tc of toolCalls) {
        let parsedArgs: Record<string, unknown> = {};
        try {
          parsedArgs = tc.function?.arguments
            ? (JSON.parse(tc.function.arguments) as Record<string, unknown>)
            : {};
        } catch {
          parsedArgs = {};
        }
        const toolResult = executeAccountSchemaTool(
          account,
          tc.function?.name || "",
          parsedArgs
        );
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(toolResult)
        });
      }
      continue;
    }

    finalContent = msgObj?.content?.trim() || "[]";
    break;
  }

  const turnUsage = buildTurnUsage(
    verifyCalls,
    resolveModelPricing(config, modelName)
  );
  if (turnUsage) options?.onUsage?.(turnUsage);

  const cleaned = finalContent.replace(/^```(?:json)?\s*|\s*```$/gi, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed) ? normalizeVerifyFixProposals(parsed) : [];
  } catch {
    return [];
  }
}

function normalizeVerifyFixProposals(proposals: AgentVerifyFixProposal[]): AgentVerifyFixProposal[] {
  return proposals.filter(item => item && typeof item.id === "string").map(item => ({
    id: item.id,
    afterValue: String(item.afterValue ?? ""),
    suggestion: String(item.suggestion ?? "AI 推荐修复方案"),
    actions: sanitizeActions(item.actions)
  }));
}
