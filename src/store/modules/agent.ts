/* 管理 Agent 的 Pinia 状态，编排清单预览、分批应用、执行取消和撤销。 */
import { computed, ref, shallowRef, toRaw } from "vue";
import { defineStore } from "pinia";
import { klona } from "klona";
import { useAccountListStore } from "./account";
import type { AccountDto } from "@/model/account-model";
import {
  executeAgentActions,
  patchModuleFromSnapshot,
  preflightAgentActions,
  restoreAccountSnapshot,
  restoreModuleFromSnapshot,
  type AgentAction,
  type ExecuteActionsOptions,
  type ExecuteActionsResult,
  type PreflightResult,
  type TrimIssueTarget
} from "@/utils/agent-executor";
import type { VerifyFixPreviewItem } from "@/utils/agent-lineage";
import {
  accountFingerprint,
  agentAccountKey,
  validateManifest,
  type AgentManifest
} from "@/utils/agent-manifest";

export interface AgentSnapshotRecord {
  id: string;
  label: string;
  before: AccountDto;
  after: string;
  targetAccountKey: string;
  createdAt: number;
  batchId?: string;
  batchLabel?: string;
  moduleName?: string;
  granularity?: "step" | "batch_module" | "linkage" | "catalog";
}

export interface BatchModuleTask {
  label: string;
  moduleName?: string;
  actions: AgentAction[];
}

export interface ExecuteBatchResult {
  batchId: string;
  completed: Array<{
    label: string;
    moduleName?: string;
    result: ExecuteActionsResult;
  }>;
  failed?: {
    label: string;
    moduleName?: string;
    error: string;
  };
}

export interface ExecuteRecordMeta {
  batchId?: string;
  batchLabel?: string;
  moduleName?: string;
  granularity?: AgentSnapshotRecord["granularity"];
}

export const useAgentStore = defineStore("agent", () => {
  const accounts = useAccountListStore();
  const manifest = ref<AgentManifest | null>(null);
  const busy = ref(false);
  const applied = ref(false);
  const error = ref("");
  const snapshot = shallowRef<{ before: AccountDto; after: string } | null>(
    null
  );
  const undoStack = shallowRef<AgentSnapshotRecord[]>([]);
  const account = computed(() => accounts.accountList[accounts.accountIndex]);
  let revision = 0;
  const targetAccountKey = ref<string | null>(null);
  let saving = false;
  let activeAbortController: AbortController | null = null;

  function clear() {
    revision++;
    manifest.value = null;
    targetAccountKey.value = null;
    snapshot.value = null;
    undoStack.value = [];
    applied.value = false;
    error.value = "";
    activeAbortController?.abort();
    activeAbortController = null;
    if (!saving) busy.value = false;
  }

  function review(
    value: unknown,
    target: AccountDto | null = account.value ?? null
  ) {
    validateManifest(value);
    manifest.value = klona(value);
    targetAccountKey.value = target
      ? agentAccountKey(target, accounts.accountList.indexOf(target))
      : null;
    applied.value = false;
    error.value = "";
  }

  function saveCurrent() {
    try {
      accounts.updateStore();
      return Promise.resolve(true);
    } catch {
      error.value = "缓存写入失败，请重试";
      return Promise.resolve(false);
    }
  }

  function pushSnapshotRecord(
    label: string,
    result: ExecuteActionsResult,
    meta?: ExecuteRecordMeta
  ): AgentSnapshotRecord {
    const record: AgentSnapshotRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label,
      before: result.before,
      after: result.afterFingerprint,
      targetAccountKey: result.targetAccountKey,
      createdAt: Date.now(),
      ...(meta?.batchId ? { batchId: meta.batchId } : {}),
      ...(meta?.batchLabel ? { batchLabel: meta.batchLabel } : {}),
      ...(meta?.moduleName ? { moduleName: meta.moduleName } : {}),
      granularity: meta?.granularity ?? "step"
    };
    undoStack.value = [...undoStack.value, record];
    snapshot.value = { before: result.before, after: result.afterFingerprint };
    targetAccountKey.value = result.targetAccountKey;
    return record;
  }

  function preflight(actions: AgentAction[]): PreflightResult | null {
    if (!account.value) return null;
    return preflightAgentActions(
      account.value,
      actions,
      accounts.accountIndex
    );
  }

  async function executeActions(
    label: string,
    actions: AgentAction[],
    opts?: ExecuteActionsOptions & ExecuteRecordMeta
  ): Promise<ExecuteActionsResult | null> {
    if (busy.value) return null;
    error.value = "";
    busy.value = true;
    saving = true;
    try {
      const result = await executeAgentActions(actions, opts);
      pushSnapshotRecord(label, result, opts);
      return result;
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : "执行失败";
      return null;
    } finally {
      saving = false;
      busy.value = false;
    }
  }

  async function executeBatch(
    batchLabel: string,
    batches: BatchModuleTask[],
    opts?: Pick<
      ExecuteActionsOptions,
      "allowNewErrors" | "allowBlockedPartial" | "expectedAccountKey"
    >
  ): Promise<ExecuteBatchResult> {
    const batchId = `batch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const completed: ExecuteBatchResult["completed"] = [];
    if (busy.value || !batches.length) {
      return { batchId, completed };
    }

    error.value = "";
    busy.value = true;
    saving = true;
    try {
      const expectedKey =
        opts?.expectedAccountKey ||
        (account.value
          ? agentAccountKey(account.value, accounts.accountIndex)
          : undefined);

      for (const task of batches) {
        try {
          const result = await executeAgentActions(task.actions, {
            ...opts,
            expectedAccountKey: expectedKey
          });
          pushSnapshotRecord(task.label, result, {
            batchId,
            batchLabel,
            moduleName: task.moduleName,
            granularity: "batch_module"
          });
          completed.push({
            label: task.label,
            moduleName: task.moduleName,
            result
          });
        } catch (cause) {
          const msg = cause instanceof Error ? cause.message : "批次执行失败";
          error.value = msg;
          return {
            batchId,
            completed,
            failed: {
              label: task.label,
              moduleName: task.moduleName,
              error: msg
            }
          };
        }
      }
      return { batchId, completed };
    } finally {
      saving = false;
      busy.value = false;
    }
  }

  async function applyFixItems(
    items: VerifyFixPreviewItem[],
    expectedKey?: string
  ): Promise<ExecuteActionsResult | null> {
    const directTrimTargets: TrimIssueTarget[] = items
      .filter(item => item.strategy === "direct" && item.msg.includes("空字符"))
      .map(item => ({
        majorKey: item.majorKey,
        type: item.objType,
        path: item.path,
        value: item.rawValue
      }));

    const actions: AgentAction[] = [];
    if (directTrimTargets.length) {
      actions.push({
        type: "trim_whitespace",
        targets: directTrimTargets
      });
    }

    // 预留：后续 AI 返回 item.actions 时可直接并入 actions 队列统一走安全执行器
    for (const item of items) {
      if (
        item.strategy === "ai" &&
        Array.isArray(item.actions) &&
        item.actions.length
      ) {
        actions.push(...item.actions);
      }
    }

    if (!actions.length) {
      return null;
    }
    return executeActions("校验一键修复", actions, {
      allowNewErrors: false,
      expectedAccountKey: expectedKey,
      granularity: "linkage"
    });
  }

  async function apply() {
    if (busy.value) return false;
    error.value = "";
    busy.value = true;
    saving = true;
    try {
      if (!account.value || !manifest.value || applied.value) {
        throw new Error("请先生成并评审清单");
      }
      if (
        agentAccountKey(account.value, accounts.accountIndex) !==
        targetAccountKey.value
      ) {
        throw new Error("请切回生成或导入清单时的账套后再应用");
      }
      const result = await executeAgentActions(
        [{ type: "add_catalog", manifest: manifest.value }],
        { expectedAccountKey: targetAccountKey.value || undefined }
      );
      pushSnapshotRecord(`导入「${manifest.value.catalog.name}」`, result, {
        granularity: "catalog"
      });
      applied.value = true;
      return true;
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : "应用失败";
      return false;
    } finally {
      saving = false;
      busy.value = false;
    }
  }

  async function undoStep(stepId?: string) {
    if (busy.value) return false;
    error.value = "";
    busy.value = true;
    saving = true;
    try {
      const stack = undoStack.value;
      const targetRecord = stepId
        ? stack[stack.length - 1]?.id === stepId
          ? stack[stack.length - 1]
          : null
        : stack[stack.length - 1] ||
          (snapshot.value && targetAccountKey.value
            ? {
                id: "legacy",
                label: "本次应用",
                before: snapshot.value.before,
                after: snapshot.value.after,
                targetAccountKey: targetAccountKey.value,
                createdAt: Date.now()
              }
            : null);

      if (!targetRecord || !account.value) {
        if (stepId && stack.some(r => r.id === stepId)) {
          throw new Error("请先撤销后续最新一步修改，再回退此步");
        }
        throw new Error("没有可撤销的助手变更");
      }

      restoreAccountSnapshot(
        targetRecord.before,
        targetRecord.after,
        targetRecord.targetAccountKey
      );

      if (stack.length > 0) {
        const nextStack = stack.slice(0, -1);
        undoStack.value = nextStack;
        const top = nextStack[nextStack.length - 1];
        snapshot.value = top
          ? { before: top.before, after: top.after }
          : null;
      } else {
        snapshot.value = null;
      }
      if (!undoStack.value.length) {
        applied.value = false;
      }
      return true;
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : "撤销失败";
      return false;
    } finally {
      saving = false;
      busy.value = false;
    }
  }

  async function undoBatch(batchId: string) {
    if (busy.value) return false;
    error.value = "";
    busy.value = true;
    saving = true;
    try {
      const stack = undoStack.value;
      const firstIdx = stack.findIndex(r => r.batchId === batchId);
      if (firstIdx < 0 || !account.value) {
        throw new Error("未找到可整批回滚的记录");
      }
      if (stack.slice(firstIdx).some(r => r.batchId !== batchId)) {
        throw new Error("请先撤销该批次之后的后续修改，再执行整批回滚");
      }
      const earliest = stack[firstIdx];
      const latest = stack[stack.length - 1];
      restoreAccountSnapshot(
        earliest.before,
        latest.after,
        latest.targetAccountKey
      );
      const nextStack = stack.slice(0, firstIdx);
      undoStack.value = nextStack;
      const top = nextStack[nextStack.length - 1];
      snapshot.value = top ? { before: top.before, after: top.after } : null;
      if (!nextStack.length) applied.value = false;
      return true;
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : "整批回滚失败";
      return false;
    } finally {
      saving = false;
      busy.value = false;
    }
  }

  async function undoBatchModule(batchId: string, moduleName: string) {
    if (busy.value) return false;
    const stack = undoStack.value;
    const targetIdx = stack.findIndex(
      r => r.batchId === batchId && r.moduleName === moduleName
    );
    if (targetIdx < 0) {
      error.value = `未找到模块「${moduleName}」的批次快照`;
      return false;
    }
    if (targetIdx === stack.length - 1) {
      return undoStep(stack[targetIdx].id);
    }

    error.value = "";
    busy.value = true;
    saving = true;
    try {
      if (!account.value) throw new Error("没有可恢复的目标账套");
      if (stack.slice(targetIdx + 1).some(r => r.batchId !== batchId)) {
        throw new Error("请先撤销该批次之后的后续修改，再局部回滚此模块");
      }
      const targetRecord = stack[targetIdx];
      const topRecord = stack[stack.length - 1];
      const committed = restoreModuleFromSnapshot(
        targetRecord.before,
        moduleName,
        topRecord.after,
        topRecord.targetAccountKey
      );
      const newTopFingerprint = accountFingerprint(committed);

      const nextStack: AgentSnapshotRecord[] = [];
      for (let i = 0; i < stack.length; i++) {
        if (i === targetIdx) continue;
        const rec = stack[i];
        if (i > targetIdx) {
          const nextBefore = klona(toRaw(rec.before)) as AccountDto;
          patchModuleFromSnapshot(nextBefore, targetRecord.before, moduleName);
          nextStack.push({
            ...rec,
            before: nextBefore,
            after: i === stack.length - 1 ? newTopFingerprint : rec.after
          });
        } else {
          nextStack.push(rec);
        }
      }
      undoStack.value = nextStack;
      const top = nextStack[nextStack.length - 1];
      snapshot.value = top ? { before: top.before, after: top.after } : null;
      return true;
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : "模块回滚失败";
      return false;
    } finally {
      saving = false;
      busy.value = false;
    }
  }

  async function undo() {
    return undoStep();
  }

  function createAbortSignal(): AbortSignal {
    activeAbortController?.abort();
    activeAbortController = new AbortController();
    return activeAbortController.signal;
  }

  function cancel() {
    activeAbortController?.abort();
    activeAbortController = null;
    if (saving) return;
    revision++;
    busy.value = false;
  }

  return {
    manifest,
    busy,
    applied,
    error,
    snapshot,
    undoStack,
    review,
    preflight,
    apply,
    undo,
    undoStep,
    undoBatch,
    undoBatchModule,
    executeActions,
    executeBatch,
    applyFixItems,
    createAbortSignal,
    saveCurrent,
    cancel,
    clear
  };
});
