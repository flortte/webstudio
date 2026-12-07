/* 把动作预检结果转成变更预览，并判断哪些动作可以快捷执行。 */
import type { AgentAction, PreflightResult } from "@/utils/agent-executor";
import type { ChatMessage, LinkagePreviewData } from "./agent-chat-types";

const NON_QUICK_ACTION_TYPES = new Set<AgentAction["type"]>([
  "add_catalog",
  "delete_catalog",
  "add_module",
  "delete_module",
  "delete_group",
  "delete_field",
  "delete_dictionary",
  "delete_dictionary_field",
  "rename_object",
  "upsert_fill",
  "delete_fill",
  "upsert_link",
  "delete_link",
  "upsert_query",
  "delete_query",
  "upsert_condition_rule",
  "delete_condition_rule"
]);

export function isLinkagePreviewApplied(message: ChatMessage): boolean {
  return message.extraInfo?.linkagePreview?.applied === true && message.extraInfo.stepReceipt?.undone !== true;
}

export function getStepReapplyPlan(message: ChatMessage, accountKey: string) {
  const receipt = message.extraInfo?.stepReceipt;
  if (!receipt?.undone || !accountKey || receipt.accountKey !== accountKey) return;
  if (message.extraInfo?.linkagePreview || !receipt.reapply?.actions.length) return;
  return receipt.reapply;
}

export function collectActionModules(actions: AgentAction[]): string[] {
  const names = new Set<string>();
  for (const action of actions) {
    if ("moduleName" in action && action.moduleName) {
      names.add(action.moduleName);
    } else if (action.type === "add_module" && action.module.name) {
      names.add(action.module.name);
    } else if (
      action.type === "rename_object" &&
      action.scope !== "dictionary"
    ) {
      const modPart = action.oldPath.split(".")[0];
      if (modPart) names.add(modPart);
    }
  }
  return Array.from(names);
}

export function isQuickPatchEligible(
  actions: AgentAction[],
  preflight: PreflightResult,
  requiresConfirmation = false
): boolean {
  if (requiresConfirmation || !actions.length || !preflight.executableActions.length) return false;
  if (
    preflight.blockedItems.length > 0 ||
    preflight.impacts.length > 0 ||
    preflight.omittedModules.length > 0 ||
    (preflight.verifyDiff?.newErrors.length ?? 0) > 0
  ) {
    return false;
  }
  let fieldMutationCount = 0;
  for (const action of actions) {
    if (NON_QUICK_ACTION_TYPES.has(action.type)) return false;
    if (action.type === "add_field" || action.type === "update_field") {
      fieldMutationCount++;
      const fieldSpec =
        action.type === "add_field" ? action.field : action.patch;
      if (
        fieldSpec.formula?.formulaClassName === "StatisticField" ||
        fieldSpec.buttonLink?.linkClassName === "Module"
      ) {
        return false;
      }
    }
  }
  if (fieldMutationCount >= 4) return false;
  if (collectActionModules(actions).length > 1) return false;
  return true;
}

function toPendingPreviewSummary(summary: string): string {
  const s = summary.trim();
  if (!s) return s;
  if (s.startsWith("已更新") || s.startsWith("已删除") || s.startsWith("已同步") || s.startsWith("已清理")) {
    return `将${s.slice(1)}`;
  }
  if (s.startsWith("已在")) {
    return `将在${s.slice(2)}`;
  }
  if (s.startsWith("新增") || s.startsWith("更新") || s.startsWith("删除")) {
    return `将${s}`;
  }
  return s;
}

export function getStandaloneOmittedModules(preview: LinkagePreviewData): string[] {
  if (!preview.omittedModules.length) return [];
  const listedInImpacts = new Set<string>();
  for (const imp of preview.impacts) {
    for (const modName of imp.impactedModules) {
      listedInImpacts.add(modName);
    }
  }
  return preview.omittedModules.filter(mod => !listedInImpacts.has(mod));
}

export function buildLinkagePreviewData(
  title: string,
  actions: AgentAction[],
  preflight: PreflightResult,
  targetKey: string,
  moduleName?: string
): LinkagePreviewData {
  const newErrors = preflight.verifyDiff?.newErrors ?? [];
  const diffs = preflight.outcomes
    .filter(outcome => outcome.status === "executable" && outcome.diff)
    .map(outcome => outcome.diff!);
  return {
    title,
    actions,
    executableActions: preflight.executableActions,
    executableSummaries: preflight.outcomes
      .filter(outcome => outcome.status === "executable" && outcome.summary)
      .map(outcome => toPendingPreviewSummary(outcome.summary)),
    diffs,
    blockedItems: preflight.blockedItems,
    impacts: preflight.impacts,
    omittedModules: preflight.omittedModules,
    newErrorsCount: newErrors.length,
    newErrorsPreview: newErrors
      .slice(0, 5)
      .map(err => `${err.path} ${err.msg}`.trim()),
    accountKey: targetKey,
    moduleName,
    applied: false,
    rejected: false
  };
}
