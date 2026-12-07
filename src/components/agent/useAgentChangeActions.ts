import type { Ref } from "vue";
import { storeToRefs } from "pinia";
import { Modal, message } from "ant-design-vue";
import type { AccountDto } from "@/model/account-model";
import { useAgentStore } from "@/store/modules/agent";
import { runAccountVerificationReport } from "@/utils/agent-lineage";
import type { AgentAction } from "@/utils/agent-executor";
import type { ManifestField } from "@/utils/agent-manifest";
import { buildLinkagePreviewData, collectActionModules, getStepReapplyPlan, isLinkagePreviewApplied, isQuickPatchEligible } from "./agent-action-preview";
import { asChatMessage, getMessageAccountKey, type ChatMessage, type ChoiceOptionMeta } from "./agent-chat-types";
import type { useAgentConversation } from "./useAgentConversation";
import type { useAgentNavigation } from "./useAgentNavigation";

export function useAgentChangeActions(options: {
  navigation: Pick<ReturnType<typeof useAgentNavigation>, "account" | "accountKey" | "currentModule">;
  conversation: Pick<ReturnType<typeof useAgentConversation>, "busy" | "currentSession" | "ensureSession" | "captureSession" | "reply" | "reviewOpen">;
  chatStreaming: Readonly<Ref<boolean>>;
  onChanged: () => void;
}) {
  const agent = useAgentStore();
  const { error, manifest, undoStack } = storeToRefs(agent);
  const { account, accountKey, currentModule } = options.navigation;
  const { busy, currentSession, ensureSession, captureSession, reply, reviewOpen } = options.conversation;
  const { chatStreaming, onChanged } = options;

  async function applyActionsWithReceipt(
    targetMsg: ChatMessage,
    label: string,
    actions: AgentAction[],
    targetKey: string,
    moduleName?: string,
    confirmedCatalogFingerprint?: string
  ) {
    const execRes = await agent.executeActions(label, actions, {
      expectedAccountKey: targetKey,
      ...(confirmedCatalogFingerprint
        ? { confirmedCatalogDeletion: true, expectedFingerprint: confirmedCatalogFingerprint }
        : {})
    });
    if (!execRes) return false;

    const topRecord = undoStack.value[undoStack.value.length - 1];
    const reportAfter = account.value
      ? runAccountVerificationReport(account.value)
      : null;
    if (!targetMsg.extraInfo) targetMsg.extraInfo = {};
    targetMsg.extraInfo.stepReceipt = {
      snapshotId: topRecord?.id,
      accountKey: execRes.targetAccountKey || targetKey,
      moduleName: moduleName || collectActionModules(actions)[0],
      reapply: targetMsg.extraInfo.linkagePreview
        ? undefined
        : { label, actions: execRes.preflight.executableActions },
      summaryLines: execRes.summaryLines,
      diffs: execRes.diffItems,
      newErrorsCount: execRes.verifyDiff.newErrors.length,
      newWarningsCount: execRes.verifyDiff.newWarnings.length,
      totalErrorsAfter: reportAfter?.card.totalErrors ?? 0,
      undone: false
    };
    captureSession();
    onChanged();
    return true;
  }

  async function routeActionsToReceiptOrPreview(
    targetMsg: ChatMessage,
    label: string,
    actions: AgentAction[],
    targetKey: string,
    requiresConfirmation = false
  ) {
    if (!targetKey || targetKey !== accountKey.value) {
      throw new Error("请切回生成方案时的账套后再执行");
    }
    const preflight = agent.preflight(actions);
    if (!preflight) {
      throw new Error("未检测到可操作的账套实例");
    }
    const moduleName =
      collectActionModules(actions)[0] || currentModule.value?.name;

    if (isQuickPatchEligible(actions, preflight, requiresConfirmation)) {
      const ok = await applyActionsWithReceipt(targetMsg, label, actions, targetKey, moduleName);
      if (!ok) throw new Error(error.value || "变更执行失败");
      return;
    }

    if (!targetMsg.extraInfo) targetMsg.extraInfo = {};
    targetMsg.extraInfo.linkagePreview = buildLinkagePreviewData(
      label,
      actions,
      preflight,
      targetKey,
      moduleName
    );
  }


  function canUndoStepReceipt(item: unknown): boolean {
    const receipt = asChatMessage(item).extraInfo?.stepReceipt;
    if (!receipt || receipt.undone || !receipt.snapshotId) return false;
    if (!receipt.accountKey || receipt.accountKey !== accountKey.value) return false;
    const top = undoStack.value[undoStack.value.length - 1];
    return Boolean(top && top.id === receipt.snapshotId);
  }

  function canConfirmLinkage(item: unknown): boolean {
    const msg = asChatMessage(item);
    const preview = msg.extraInfo?.linkagePreview;
    if (!preview || isLinkagePreviewApplied(msg) || preview.rejected) return false;
    if (!preview.executableActions.length) return false;
    if (preview.blockedItems.length > 0 || preview.newErrorsCount > 0) return false;
    return Boolean(preview.accountKey && preview.accountKey === accountKey.value);
  }

  async function applyChoiceOption(item: unknown, choice: ChoiceOptionMeta) {
    const msg = asChatMessage(item);
    if (busy.value || chatStreaming.value || !account.value || msg.extraInfo?.choiceResolved) return;
    const targetKey = getMessageAccountKey(msg);
    if (!targetKey || targetKey !== accountKey.value) {
      message.warning("请切回生成方案时的账套后再选择");
      return;
    }
    if (!choice.actions.length) {
      message.warning("该选项暂无可执行变更动作");
      return;
    }
    choice.selected = true;
    if (msg.extraInfo) msg.extraInfo.choiceResolved = true;

    const followMsg = reply(`已选择「${choice.label}」`);
    try {
      await routeActionsToReceiptOrPreview(
        followMsg,
        choice.label.slice(0, 20),
        choice.actions,
        targetKey
      );
    } catch (err) {
      followMsg.content =
        err instanceof Error ? err.message : "执行选择方案失败";
    }
  }

  async function confirmLinkagePreview(item: unknown) {
    const msg = asChatMessage(item);
    const preview = msg.extraInfo?.linkagePreview;
    if (!preview || isLinkagePreviewApplied(msg) || preview.rejected || busy.value || chatStreaming.value) return;
    if (!account.value || !preview.accountKey || preview.accountKey !== accountKey.value) {
      message.warning("当前打开账套已切换，请切回原账套后再确认应用");
      return;
    }
    if (!canConfirmLinkage(msg)) return;

    const execute = async (confirmedCatalogFingerprint?: string) => {
      if (busy.value || !canConfirmLinkage(msg) || msg.extraInfo?.linkagePreview !== preview) return;
      try {
        const ok = await applyActionsWithReceipt(
          msg,
          preview.title.slice(0, 20),
          preview.executableActions,
          preview.accountKey,
          preview.moduleName,
          confirmedCatalogFingerprint
        );
        if (ok) {
          preview.applied = true;
          message.success("变更方案已应用");
        } else {
          message.warning(error.value || "应用变更方案失败");
        }
      } catch (err) {
        message.error(err instanceof Error ? err.message : "应用变更方案失败");
      }
    };

    if (!preview.executableActions.some(action => action.type === "delete_catalog")) {
      await execute();
      return;
    }
    const refreshed = agent.preflight(preview.actions);
    if (!refreshed) return;
    const refreshedPreview = buildLinkagePreviewData(preview.title, preview.actions, refreshed, preview.accountKey, preview.moduleName);
    const previousDeletions = preview.diffs?.filter(diff => diff.actionType === "delete_catalog");
    const currentDeletions = refreshedPreview.diffs?.filter(diff => diff.actionType === "delete_catalog") || [];
    if (!refreshed.ok || JSON.stringify(previousDeletions) !== JSON.stringify(currentDeletions)) {
      if (msg.extraInfo) msg.extraInfo.linkagePreview = refreshedPreview;
      message.warning("账套已更新，请核对最新预览后再确认删除");
      return;
    }
    const descriptions = currentDeletions.map(diff => `${diff.targetLabel}（${diff.changes.length - 1} 个模块）`);
    Modal.confirm({
      title: "确认删除业务空间？",
      content: `将从当前账套移除 ${descriptions.join("、")} 及其下属模块。`,
      okText: "确认删除",
      okType: "danger",
      cancelText: "取消",
      onOk: () => execute(refreshed.accountFingerprint)
    });
  }

  function cancelLinkagePreview(item: unknown) {
    const msg = asChatMessage(item);
    const preview = msg.extraInfo?.linkagePreview;
    if (!preview || isLinkagePreviewApplied(msg) || preview.rejected) return;
    preview.rejected = true;
  }


  async function undoStepFromMessage(item: unknown) {
    const msg = asChatMessage(item);
    const receipt = msg.extraInfo?.stepReceipt;
    if (!receipt?.snapshotId || busy.value || !canUndoStepReceipt(msg)) return;
    const ok = await agent.undoStep(receipt.snapshotId);
    if (ok) {
      receipt.undone = true;
      if (msg.extraInfo?.linkagePreview) msg.extraInfo.linkagePreview.applied = false;
      captureSession();
      onChanged();
      message.success("已撤销该步修改");
    }
  }

  async function reapplyStepFromMessage(item: unknown) {
    if (busy.value || chatStreaming.value) return;
    const msg = asChatMessage(item);
    const targetKey = accountKey.value;
    const plan = getStepReapplyPlan(msg, targetKey);
    if (!plan) return;
    try {
      await routeActionsToReceiptOrPreview(msg, plan.label, plan.actions, targetKey);
      if (!msg.extraInfo?.stepReceipt?.undone) message.success("已重新应用该步修改");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "重新应用失败");
    }
  }

  async function tryImportJsonManifest(
    file: File,
    target: AccountDto | undefined,
    targetKey: string
  ): Promise<boolean> {
    try {
      const data: unknown = JSON.parse(await file.text());
      if (target !== account.value) throw new Error("账套已切换，请重新导入");
      if (busy.value) throw new Error("正在应用清单，请稍后重新导入");
      agent.review(data);
      const session = ensureSession(file.name);
      session.manifestAccountKey = targetKey;
      if (!session.messages.length) session.title = file.name.slice(0, 24);
      captureSession(true);
      reply(`已读取 ${file.name}。`, true);
      return true;
    } catch (cause) {
      agent.error = cause instanceof Error ? cause.message : "清单读取失败";
      return false;
    }
  }


  async function applyManifest() {
    const targetKey = accountKey.value;
    if (!targetKey || currentSession.value?.manifestAccountKey !== targetKey) {
      message.warning("请切回导入清单时的账套后再应用");
      return;
    }
    if (await agent.apply()) {
      captureSession();
      reviewOpen.value = false;
      onChanged();
      const topRecord = undoStack.value[undoStack.value.length - 1];
      const reportAfter = account.value
        ? runAccountVerificationReport(account.value)
        : null;
      reply("清单已应用到账套。", {
        stepReceipt: {
          snapshotId: topRecord?.id,
          accountKey: targetKey,
          summaryLines: manifest.value
            ? [`已应用清单「${manifest.value.title}」`]
            : ["已完成清单应用"],
          newErrorsCount: 0,
          newWarningsCount: 0,
          totalErrorsAfter: reportAfter?.card.totalErrors ?? 0,
          undone: false
        }
      });
    }
  }


  function renameManifestCatalog(name: string) {
    if (manifest.value) manifest.value.catalog.name = name;
  }

  function setManifestFieldRequired(field: ManifestField, required: boolean) {
    field.required = required;
  }

  return {
    routeActionsToReceiptOrPreview, applyChoiceOption, canUndoStepReceipt, canConfirmLinkage,
    confirmLinkagePreview, cancelLinkagePreview, undoStepFromMessage, reapplyStepFromMessage,
    tryImportJsonManifest, applyManifest, renameManifestCatalog, setManifestFieldRequired
  };
}
