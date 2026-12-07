/* 归一化各模型返回的 Token 用量，并汇总每轮调用与估算费用。 */
import type { ResolvedModelPricing } from "@/utils/agent-model-config";

export interface AgentCallUsage {
  provider: string;
  model: string;
  promptTokens: number;
  uncachedInputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  totalTokens: number;
  cacheHitRate: number;
  durationMs?: number;
}

export interface AgentTurnCostLine {
  model: string;
  kind: "input" | "output" | "cacheRead" | "cacheWrite";
  tokens: number;
  pricePerMillion: number;
  cost: number;
}

export interface AgentTurnCostEstimate {
  totalCost: number;
  apiCost: number;
  planCost: number;
  currency: string;
  pricingLabel: string;
  lines: AgentTurnCostLine[];
}

export interface AgentTurnUsage extends AgentCallUsage {
  calls: AgentCallUsage[];
  costEstimate?: AgentTurnCostEstimate | null;
}

function safeNonNegInt(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

export function normalizeRawUsage(
  raw: unknown,
  meta: { provider: string; model: string; durationMs?: number }
): AgentCallUsage | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, any>;
  const promptDetails =
    (obj.prompt_tokens_details as Record<string, any> | undefined) ??
    (obj.input_tokens_details as Record<string, any> | undefined);
  const outputDetails =
    (obj.completion_tokens_details as Record<string, any> | undefined) ??
    (obj.output_tokens_details as Record<string, any> | undefined);

  const rawPrompt = safeNonNegInt(obj.prompt_tokens ?? obj.input_tokens);
  const cacheReadTokens = safeNonNegInt(
    promptDetails?.cached_tokens ??
      obj.prompt_cache_hit_tokens ??
      obj.cache_read_input_tokens
  );
  const cacheWriteTokens = safeNonNegInt(
    obj.cache_creation_input_tokens ??
      promptDetails?.cache_creation_tokens ??
      promptDetails?.cache_write_tokens
  );
  const uncachedInputTokens =
    obj.prompt_cache_miss_tokens != null
      ? safeNonNegInt(obj.prompt_cache_miss_tokens)
      : Math.max(0, rawPrompt - cacheReadTokens - cacheWriteTokens);
  const promptTokens =
    rawPrompt || uncachedInputTokens + cacheReadTokens + cacheWriteTokens;
  const outputTokens = safeNonNegInt(obj.completion_tokens ?? obj.output_tokens);
  const reasoningTokens = safeNonNegInt(
    outputDetails?.reasoning_tokens ?? obj.reasoning_tokens
  );
  const totalTokens =
    safeNonNegInt(obj.total_tokens) || promptTokens + outputTokens;

  if (!totalTokens && !promptTokens && !outputTokens) return null;

  const cacheHitRate =
    promptTokens > 0
      ? Math.min(100, Math.round((cacheReadTokens / promptTokens) * 1000) / 10)
      : 0;

  return {
    provider: meta.provider,
    model: meta.model,
    promptTokens,
    uncachedInputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    outputTokens,
    reasoningTokens,
    totalTokens,
    cacheHitRate,
    ...(meta.durationMs !== undefined ? { durationMs: meta.durationMs } : {})
  };
}

export function buildTurnCostEstimate(
  calls: AgentCallUsage[],
  pricing?: ResolvedModelPricing | null
): AgentTurnCostEstimate | null {
  if (!calls.length || !pricing) return null;
  const lines: AgentTurnCostLine[] = [];
  let totalCost = 0;

  const grouped = new Map<string, AgentCallUsage[]>();
  for (const call of calls) {
    const key = call.model || "unknown";
    const list = grouped.get(key) ?? [];
    list.push(call);
    grouped.set(key, list);
  }

  for (const [model, groupCalls] of grouped) {
    const uncached = groupCalls.reduce((s, c) => s + c.uncachedInputTokens, 0);
    const output = groupCalls.reduce((s, c) => s + c.outputTokens, 0);
    const cacheRead = groupCalls.reduce((s, c) => s + c.cacheReadTokens, 0);
    const cacheWrite = groupCalls.reduce((s, c) => s + c.cacheWriteTokens, 0);

    const addLine = (
      kind: AgentTurnCostLine["kind"],
      tokens: number,
      pricePerMillion: number
    ) => {
      if (tokens <= 0 && kind !== "input" && kind !== "output") return;
      const cost = (tokens * pricePerMillion) / 1_000_000;
      totalCost += cost;
      lines.push({ model, kind, tokens, pricePerMillion, cost });
    };

    addLine("input", uncached, pricing.inputPerMillion);
    addLine("output", output, pricing.outputPerMillion);
    addLine("cacheRead", cacheRead, pricing.cacheReadPerMillion);
    addLine("cacheWrite", cacheWrite, pricing.cacheWritePerMillion);
  }

  return {
    totalCost,
    apiCost: totalCost,
    planCost: 0,
    currency: pricing.currency === "USD" ? "$" : "¥",
    pricingLabel: pricing.label,
    lines
  };
}

export function buildTurnUsage(
  calls: AgentCallUsage[],
  pricing?: ResolvedModelPricing | null
): AgentTurnUsage | undefined {
  if (!calls.length) return undefined;
  const promptTokens = calls.reduce((s, c) => s + c.promptTokens, 0);
  const uncachedInputTokens = calls.reduce((s, c) => s + c.uncachedInputTokens, 0);
  const cacheReadTokens = calls.reduce((s, c) => s + c.cacheReadTokens, 0);
  const cacheWriteTokens = calls.reduce((s, c) => s + c.cacheWriteTokens, 0);
  const outputTokens = calls.reduce((s, c) => s + c.outputTokens, 0);
  const reasoningTokens = calls.reduce((s, c) => s + c.reasoningTokens, 0);
  const totalTokens = calls.reduce((s, c) => s + c.totalTokens, 0);
  const durationMs = calls.reduce((s, c) => s + (c.durationMs ?? 0), 0);
  const last = calls[calls.length - 1];
  const cacheHitRate =
    promptTokens > 0
      ? Math.min(100, Math.round((cacheReadTokens / promptTokens) * 1000) / 10)
      : 0;

  return {
    provider: last.provider,
    model: last.model,
    promptTokens,
    uncachedInputTokens,
    cacheReadTokens,
    cacheWriteTokens,
    outputTokens,
    reasoningTokens,
    totalTokens,
    cacheHitRate,
    ...(durationMs > 0 ? { durationMs } : {}),
    calls,
    costEstimate: buildTurnCostEstimate(calls, pricing)
  };
}
