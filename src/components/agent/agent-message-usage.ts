import { loadAgentModelConfig, resolveModelPricing } from "@/utils/agent-model-config";
import { buildTurnUsage, type AgentTurnUsage } from "@/utils/agent-usage";
import type { ChatMessage } from "./agent-chat-types";

export function appendUsageToMessage(msg: ChatMessage, incoming: AgentTurnUsage, userName: string) {
  if (!msg.extraInfo) msg.extraInfo = {};
  const existingCalls = msg.extraInfo.usage?.calls ?? [];
  const mergedCalls = [...existingCalls, ...incoming.calls];
  const cfg = loadAgentModelConfig(userName);
  if (cfg.transportMode === "direct" && cfg.useCustomModel) {
    const pricing = resolveModelPricing(cfg, mergedCalls[0]?.model || cfg.modelName);
    msg.extraInfo.usage = buildTurnUsage(mergedCalls, pricing) ?? incoming;
    return;
  }
  // 公司内部服务：优先沿用后端返回的 costEstimate，不由前端预设表擅自估算
  const rebuilt = buildTurnUsage(mergedCalls, null) ?? incoming;
  const previousEstimate = msg.extraInfo.usage?.costEstimate;
  const incomingEstimate = incoming.costEstimate;
  const costEstimate = previousEstimate && incomingEstimate && previousEstimate.currency === incomingEstimate.currency
    ? {
        ...incomingEstimate,
        totalCost: previousEstimate.totalCost + incomingEstimate.totalCost,
        apiCost: previousEstimate.apiCost + incomingEstimate.apiCost,
        planCost: previousEstimate.planCost + incomingEstimate.planCost,
        lines: [...previousEstimate.lines, ...incomingEstimate.lines]
      }
    : incomingEstimate ?? previousEstimate;
  msg.extraInfo.usage = costEstimate ? { ...rebuilt, costEstimate } : rebuilt;
}
