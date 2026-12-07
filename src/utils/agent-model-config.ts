/* 管理模型配置和通道选择，处理密钥脱敏、服务连通性测试及计费单价。 */
import { ref } from "vue";
import { agentJson } from "@/api/agent";

export type AgentTransportMode = "direct" | "backend";
export type AgentPricingCurrency = "CNY" | "USD";

export interface AgentModelPricing {
  currency?: AgentPricingCurrency;
  /** 每百万未缓存输入 Token 单价 */
  inputPerMillion?: number;
  /** 每百万输出 Token 单价 */
  outputPerMillion?: number;
  /** 每百万缓存读取 Token 单价 */
  cacheReadPerMillion?: number;
  /** 每百万缓存写入 Token 单价 */
  cacheWritePerMillion?: number;
}

export interface AgentModelConfig {
  useCustomModel: boolean;
  modelName: string;
  baseUrl: string;
  apiKey: string;
  transportMode: AgentTransportMode;
  showCostEstimate?: boolean;
  pricing?: AgentModelPricing;
}

/** 后端账号模型配置接口契约（保存后再次打开仅返回脱敏 apikey，如 ************6b30） */
export interface BackendAccountModelConfigDto {
  enabled: boolean;
  model: string;
  apiurl: string;
  apikey: string;
}

export const DEFAULT_ARK_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3";

const STORAGE_PREFIX = "studio-agent-model-config:";

/** 用于通知侧栏与弹窗实时感知模型配置变更 */
export const agentModelConfigVersion = ref(0);

function normalizeNonNegativeNumber(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return undefined;
  }
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function normalizePricing(
  raw?: Partial<AgentModelPricing> | null
): AgentModelPricing | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const currency: AgentPricingCurrency | undefined =
    raw.currency === "USD" ? "USD" : raw.currency === "CNY" ? "CNY" : undefined;
  const inputPerMillion = normalizeNonNegativeNumber(raw.inputPerMillion);
  const outputPerMillion = normalizeNonNegativeNumber(raw.outputPerMillion);
  const cacheReadPerMillion = normalizeNonNegativeNumber(raw.cacheReadPerMillion);
  const cacheWritePerMillion = normalizeNonNegativeNumber(raw.cacheWritePerMillion);
  if (
    inputPerMillion === undefined &&
    outputPerMillion === undefined &&
    cacheReadPerMillion === undefined &&
    cacheWritePerMillion === undefined &&
    currency !== "USD"
  ) {
    return undefined;
  }
  return {
    ...(currency ? { currency } : {}),
    ...(inputPerMillion !== undefined ? { inputPerMillion } : {}),
    ...(outputPerMillion !== undefined ? { outputPerMillion } : {}),
    ...(cacheReadPerMillion !== undefined ? { cacheReadPerMillion } : {}),
    ...(cacheWritePerMillion !== undefined ? { cacheWritePerMillion } : {})
  };
}

export interface ResolvedModelPricing {
  source: "custom" | "preset";
  label: string;
  currency: AgentPricingCurrency;
  inputPerMillion: number;
  outputPerMillion: number;
  cacheReadPerMillion: number;
  cacheWritePerMillion: number;
}

/**
 * 判断是否处于火山方舟高峰时段：
 * 北京时间工作日（周一至周五）09:00-12:00、14:00-18:00 为高峰时段，其余为空闲时段（约5折）。
 */
export function isArkPeakHours(now: Date = new Date()): boolean {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const cst = new Date(utcMs + 8 * 3600_000);
  const day = cst.getDay();
  if (day === 0 || day === 6) return false;
  const hour = cst.getHours();
  return (hour >= 9 && hour < 12) || (hour >= 14 && hour < 18);
}

interface PresetPricingEntry {
  pattern: RegExp;
  label: string;
  inputPerMillion: number;
  outputPerMillion: number;
  cacheReadPerMillion: number;
  cacheWritePerMillion: number;
  /** 支持方舟峰谷分时（空闲时段为高峰 5 折）；"always" 表示始终分时，"ark" 表示仅火山方舟 URL 启用 */
  offPeakHalf?: "always" | "ark";
}

const MODEL_PRICING_PRESETS: PresetPricingEntry[] = [
  {
    pattern: /deepseek[-_ ]?v4[-_ .]*1[-_ ]?flash|deepseek.*flash/i,
    label: "DeepSeek V4.1 Flash",
    // 高峰基准 1.6 / 6.4（与方舟控制台一致；空闲时段自动半价 0.8 / 3.2）
    inputPerMillion: 1.6,
    outputPerMillion: 6.4,
    cacheReadPerMillion: 0.032,
    cacheWritePerMillion: 0,
    offPeakHalf: "always"
  },
  {
    pattern: /deepseek[-_ ]?v4[-_ ]?pro/i,
    label: "DeepSeek V4 Pro",
    inputPerMillion: 9,
    outputPerMillion: 27,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 0,
    offPeakHalf: "always"
  },
  {
    pattern: /deepseek[-_ ]?(r1|reasoner)/i,
    label: "DeepSeek Reasoner",
    inputPerMillion: 4,
    outputPerMillion: 16,
    cacheReadPerMillion: 1,
    cacheWritePerMillion: 0,
    offPeakHalf: "ark"
  },
  {
    pattern: /deepseek/i,
    label: "DeepSeek Chat",
    inputPerMillion: 2,
    outputPerMillion: 8,
    cacheReadPerMillion: 0.04,
    cacheWritePerMillion: 0,
    offPeakHalf: "ark"
  },
  {
    pattern: /doubao[-_ ]?seed.*2.*pro/i,
    label: "Doubao Seed Pro 参考价",
    inputPerMillion: 6,
    outputPerMillion: 30,
    cacheReadPerMillion: 1.2,
    cacheWritePerMillion: 0
  },
  {
    pattern: /doubao[-_ ]?seed.*turbo/i,
    label: "Doubao Seed Turbo 参考价",
    inputPerMillion: 3,
    outputPerMillion: 15,
    cacheReadPerMillion: 0.6,
    cacheWritePerMillion: 0
  },
  {
    pattern: /doubao[-_ ]?seed/i,
    label: "Doubao Seed 参考价",
    inputPerMillion: 0.8,
    outputPerMillion: 8,
    cacheReadPerMillion: 0.16,
    cacheWritePerMillion: 0
  },
  {
    pattern: /doubao.*lite/i,
    label: "Doubao Lite 参考价",
    inputPerMillion: 0.3,
    outputPerMillion: 0.6,
    cacheReadPerMillion: 0.06,
    cacheWritePerMillion: 0
  },
  {
    pattern: /doubao/i,
    label: "Doubao Pro 参考价",
    inputPerMillion: 0.8,
    outputPerMillion: 2,
    cacheReadPerMillion: 0.16,
    cacheWritePerMillion: 0
  },
  {
    pattern: /kimi|moonshot/i,
    label: "Moonshot / Kimi 参考价",
    inputPerMillion: 4,
    outputPerMillion: 16,
    cacheReadPerMillion: 0.8,
    cacheWritePerMillion: 0
  },
  {
    pattern: /qwen/i,
    label: "通义千问 参考价",
    inputPerMillion: 0.8,
    outputPerMillion: 2,
    cacheReadPerMillion: 0.2,
    cacheWritePerMillion: 0
  },
  {
    pattern: /gpt-4o-mini/i,
    label: "GPT-4o mini 参考价",
    inputPerMillion: 1.1,
    outputPerMillion: 4.4,
    cacheReadPerMillion: 0.55,
    cacheWritePerMillion: 0
  },
  {
    pattern: /gpt-4o/i,
    label: "GPT-4o 参考价",
    inputPerMillion: 18,
    outputPerMillion: 72,
    cacheReadPerMillion: 9,
    cacheWritePerMillion: 0
  }
];

function roundPrice(val: number): number {
  return Math.round(val * 1_000_000) / 1_000_000;
}

export function matchPresetModelPricing(
  modelName?: string | null,
  baseUrl?: string | null,
  now?: Date
): ResolvedModelPricing | null {
  const name = (modelName || "").trim();
  if (!name) return null;
  const hit = MODEL_PRICING_PRESETS.find(item => item.pattern.test(name));
  if (!hit) return null;

  const isArk =
    Boolean(baseUrl) &&
    /volces\.com|ark\.cn/i.test(baseUrl || "");
  const supportsTimeSlot =
    hit.offPeakHalf === "always" || (hit.offPeakHalf === "ark" && isArk);
  if (!supportsTimeSlot) {
    return {
      source: "preset",
      label: hit.label,
      currency: "CNY",
      inputPerMillion: hit.inputPerMillion,
      outputPerMillion: hit.outputPerMillion,
      cacheReadPerMillion: hit.cacheReadPerMillion,
      cacheWritePerMillion: hit.cacheWritePerMillion
    };
  }

  const peak = isArkPeakHours(now);
  const factor = peak ? 1 : 0.5;
  return {
    source: "preset",
    label: `${hit.label}（${peak ? "高峰时段" : "空闲时段"}）`,
    currency: "CNY",
    inputPerMillion: roundPrice(hit.inputPerMillion * factor),
    outputPerMillion: roundPrice(hit.outputPerMillion * factor),
    cacheReadPerMillion: roundPrice(hit.cacheReadPerMillion * factor),
    cacheWritePerMillion: roundPrice(hit.cacheWritePerMillion * factor)
  };
}

export function resolveModelPricing(
  config?: AgentModelConfig | null,
  modelOverride?: string | null,
  now?: Date
): ResolvedModelPricing | null {
  if (config?.useCustomModel && config.showCostEstimate === false) {
    return null;
  }
  const modelName = (modelOverride || config?.modelName || "").trim();
  const preset = matchPresetModelPricing(modelName, config?.baseUrl, now);
  const custom = normalizePricing(config?.pricing);
  const hasCustomNumeric =
    custom !== undefined &&
    (custom.inputPerMillion !== undefined ||
      custom.outputPerMillion !== undefined ||
      custom.cacheReadPerMillion !== undefined ||
      custom.cacheWritePerMillion !== undefined);
  if (custom && hasCustomNumeric) {
    const currency: AgentPricingCurrency = custom.currency === "USD" ? "USD" : "CNY";
    const sameCurrencyPreset = currency === "CNY" ? preset : null;
    return {
      source: "custom",
      label: "自定义单价",
      currency,
      inputPerMillion:
        custom.inputPerMillion ?? sameCurrencyPreset?.inputPerMillion ?? 0,
      outputPerMillion:
        custom.outputPerMillion ?? sameCurrencyPreset?.outputPerMillion ?? 0,
      cacheReadPerMillion:
        custom.cacheReadPerMillion ??
        sameCurrencyPreset?.cacheReadPerMillion ??
        Math.round((custom.inputPerMillion ?? 0) * 0.2 * 1000) / 1000,
      cacheWritePerMillion:
        custom.cacheWritePerMillion ?? sameCurrencyPreset?.cacheWritePerMillion ?? 0
    };
  }
  return preset;
}

export function inferModelProviderLabel(
  baseUrl?: string | null,
  modelName?: string | null,
  transport?: "direct" | "backend"
): string {
  if (transport === "backend") return "后端托管";
  const url = (baseUrl || "").toLowerCase();
  const model = (modelName || "").toLowerCase();
  if (url.includes("volces.com") || url.includes("ark.cn")) return "火山方舟";
  if (url.includes("deepseek") || model.includes("deepseek")) return "DeepSeek";
  if (url.includes("dashscope") || model.includes("qwen")) return "阿里云百炼";
  if (url.includes("openai.com") || model.startsWith("gpt-")) return "OpenAI";
  if (url.includes("moonshot") || model.includes("kimi")) return "Moonshot";
  if (url.includes("bigmodel")) return "智谱清言";
  try {
    const parsed = new URL(baseUrl || "");
    if (parsed.hostname) return parsed.hostname;
  } catch {
    // ignore invalid URL
  }
  return "直连模型";
}

export function createDefaultAgentModelConfig(): AgentModelConfig {
  return {
    useCustomModel: false,
    modelName: "",
    baseUrl: DEFAULT_ARK_BASE_URL,
    apiKey: "",
    transportMode: "direct",
    showCostEstimate: true
  };
}

export function resolveCurrentLoginUser(): string {
  try {
    const raw = localStorage.getItem("login_user");
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { user?: unknown };
    return typeof parsed?.user === "string" ? parsed.user.trim() : "";
  } catch {
    return "";
  }
}

function getStorageKey(userName?: string | null): string {
  const user = (userName ?? resolveCurrentLoginUser()).trim();
  return `${STORAGE_PREFIX}${user || "__guest__"}`;
}

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function maskApiKey(apiKey: string): string {
  const trimmed = apiKey.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 4) return "*".repeat(trimmed.length);
  return `${"*".repeat(Math.min(12, trimmed.length - 4))}${trimmed.slice(-4)}`;
}

/** 判断是否为后端返回的脱敏掩码密钥（如 ************6b30），避免误当明文或覆盖后端真实密钥 */
export function isMaskedApiKey(apiKey: string): boolean {
  const trimmed = apiKey.trim();
  return /^\*{4,}[A-Za-z0-9_-]{0,8}$/.test(trimmed);
}

export function fromBackendModelConfig(
  dto: Partial<BackendAccountModelConfigDto>
): AgentModelConfig {
  return {
    useCustomModel: Boolean(dto.enabled),
    modelName: typeof dto.model === "string" ? dto.model : "",
    baseUrl:
      typeof dto.apiurl === "string" && dto.apiurl.trim()
        ? dto.apiurl
        : DEFAULT_ARK_BASE_URL,
    apiKey: typeof dto.apikey === "string" ? dto.apikey : "",
    transportMode: "backend"
  };
}

/**
 * 构建提交后端保存的参数：仅当用户输入了新的非掩码密钥时才携带 apikey，
 * 防止未改密钥时把脱敏展示值（如 ************6b30）覆盖进服务端。
 */
export function toBackendModelSavePayload(
  config: AgentModelConfig,
  previousMaskedKey?: string
): Omit<BackendAccountModelConfigDto, "apikey"> & { apikey?: string } {
  const trimmedKey = config.apiKey.trim();
  const keyUnchanged =
    !trimmedKey ||
    isMaskedApiKey(trimmedKey) ||
    (previousMaskedKey !== undefined && trimmedKey === previousMaskedKey.trim());

  return {
    enabled: Boolean(config.useCustomModel),
    model: config.modelName.trim(),
    apiurl: normalizeBaseUrl(config.baseUrl) || DEFAULT_ARK_BASE_URL,
    ...(keyUnchanged ? {} : { apikey: trimmedKey })
  };
}

export function loadAgentModelConfig(
  userName?: string | null
): AgentModelConfig {
  const fallback = createDefaultAgentModelConfig();
  try {
    const raw = localStorage.getItem(getStorageKey(userName));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AgentModelConfig>;
    return {
      useCustomModel: Boolean(parsed.useCustomModel),
      modelName:
        typeof parsed.modelName === "string" ? parsed.modelName : "",
      baseUrl:
        typeof parsed.baseUrl === "string" && parsed.baseUrl.trim()
          ? parsed.baseUrl
          : DEFAULT_ARK_BASE_URL,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      transportMode: parsed.transportMode === "backend" ? "backend" : "direct",
      showCostEstimate: parsed.showCostEstimate !== false,
      pricing: normalizePricing(parsed.pricing)
    };
  } catch {
    return fallback;
  }
}

export function saveAgentModelConfig(
  config: AgentModelConfig,
  userName?: string | null
): AgentModelConfig {
  const pricing = normalizePricing(config.pricing);
  const normalized: AgentModelConfig = {
    useCustomModel: Boolean(config.useCustomModel),
    modelName: config.modelName.trim(),
    baseUrl: normalizeBaseUrl(config.baseUrl) || DEFAULT_ARK_BASE_URL,
    apiKey: config.apiKey.trim(),
    transportMode: config.transportMode === "backend" ? "backend" : "direct",
    showCostEstimate: config.showCostEstimate !== false,
    ...(pricing ? { pricing } : {})
  };
  localStorage.setItem(getStorageKey(userName), JSON.stringify(normalized));
  agentModelConfigVersion.value++;
  return normalized;
}

export function clearAgentModelConfig(userName?: string | null): void {
  localStorage.removeItem(getStorageKey(userName));
  agentModelConfigVersion.value++;
}

export function isCustomModelConfigReady(config: AgentModelConfig): boolean {
  const key = config.apiKey.trim();
  return Boolean(
    config.useCustomModel &&
      config.modelName.trim() &&
      config.baseUrl.trim() &&
      key &&
      !isMaskedApiKey(key)
  );
}

export function resolveActiveTransport(config: AgentModelConfig): "backend" | "direct" | "unconfigured" {
  if (config.transportMode === "backend") return "backend";
  return isCustomModelConfigReady(config) ? "direct" : "unconfigured";
}

export async function loadBackendModelConfig(signal?: AbortSignal): Promise<AgentModelConfig> {
  return fromBackendModelConfig(await agentJson<BackendAccountModelConfigDto>("/model-config", "GET", undefined, signal));
}

export async function saveBackendModelConfig(config: AgentModelConfig, signal?: AbortSignal): Promise<AgentModelConfig> {
  const dto = await agentJson<BackendAccountModelConfigDto>("/model-config", "PUT", toBackendModelSavePayload(config), signal);
  return fromBackendModelConfig(dto);
}

/**
 * 校验并测试 OpenAI / 火山方舟兼容接口连通性
 */
export async function testAgentModelConnection(
  config: AgentModelConfig,
  signal?: AbortSignal
): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  if (config.transportMode === "backend") {
    return agentJson("/model-config/test", "POST", toBackendModelSavePayload(config), signal);
  }
  const baseUrl = normalizeBaseUrl(config.baseUrl);
  const model = config.modelName.trim();
  const apiKey = config.apiKey.trim();
  if (!model || !baseUrl || !apiKey) {
    return {
      ok: false,
      latencyMs: 0,
      message: "请先完整填写模型名称、AI服务地址和 API密钥"
    };
  }

  const endpoint = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl}/chat/completions`;
  const startedAt = performance.now();

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Reply OK" }],
        max_tokens: 8,
        temperature: 0
      }),
      signal
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    if (!res.ok) {
      let detail = "";
      try {
        const errJson = (await res.json()) as {
          error?: { message?: string };
          message?: string;
        };
        detail = errJson?.error?.message || errJson?.message || "";
      } catch {
        detail = await res.text().catch(() => "");
      }
      const msg =
        res.status === 401 || res.status === 403
          ? "鉴权失败，请检查 API 密钥是否正确"
          : res.status === 404
            ? "接口地址或模型端点不存在，请检查模型名称与服务地址"
            : `服务响应异常 (${res.status})${detail ? `：${detail.slice(0, 120)}` : ""}`;
      return { ok: false, latencyMs, message: msg };
    }
    return {
      ok: true,
      latencyMs,
      message: `连接成功（响应耗时 ${latencyMs} ms）`
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    return {
      ok: false,
      latencyMs,
      message:
        err instanceof Error
          ? `连接失败：${err.message}`
          : "连接失败，请检查网络或跨域限制"
    };
  }
}
