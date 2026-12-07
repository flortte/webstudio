import { computed, h, ref, watch, type Ref } from "vue";
import { onClickOutside, useNow } from "@vueuse/core";
import { storeToRefs } from "pinia";
import { InboxOutlined, UndoOutlined } from "@ant-design/icons-vue";
import { Button, Modal, Tooltip, message } from "ant-design-vue";
import { useAccountListStore } from "@/store/modules/account";
import { useAgentStore } from "@/store/modules/agent";
import type { LineageCardData, VerifyCardData } from "@/utils/agent-lineage";
import { agentAccountKey } from "@/utils/agent-manifest";
import type { AgentTurnUsage } from "@/utils/agent-usage";
import { uuid } from "@/utils/uuid";
import type { ChatMessage, ChoiceOptionMeta, LinkagePreviewData, StepReceiptData, ThinkingTraceData } from "./agent-chat-types";
import type { useAgentNavigation } from "./useAgentNavigation";
import { useAgentSessions } from "./useAgentSessions";

export function useAgentConversation(options: {
  navigation: Pick<ReturnType<typeof useAgentNavigation>, "captureContext">;
  open: Readonly<Ref<boolean>>;
  activeUserName: Readonly<Ref<string>>;
  chatStreaming: Readonly<Ref<boolean>>;
  clearAttachments: () => void;
  onContextReset: () => void;
  resetScroll: () => void;
  restoreScroll: () => void;
}) {
  const accounts = useAccountListStore();
  const agent = useAgentStore();
  const { manifest, snapshot, applied, busy: storeBusy } = storeToRefs(agent);
  const { captureContext } = options.navigation;
  const { open, activeUserName, chatStreaming } = options;
  const working = computed(() => storeBusy.value || chatStreaming.value);
  const reviewOpen = ref(false);
  const input = ref("");

  const {
    activeId, backendSessions, currentSession, sessionLoading, sessions, sessionSyncError,
    ensureSession, loadSession, removeSession, retrySessionSync, sessionHasMessages, syncSession, updateSessionMetadata
  } = useAgentSessions({ userName: activeUserName, open, working, streaming: chatStreaming, onContextChange: resetConversationContext });
  const busy = computed(() => working.value || sessionLoading.value);

  const historyOpen = ref(false);
  const historyPanel = ref<HTMLElement | null>(null);
  const historyButton = ref();
  onClickOutside(historyPanel, () => { historyOpen.value = false; }, { ignore: [historyButton] });
  const historySearch = ref("");
  const showArchived = ref(false);
  const renameId = ref("");
  const renameTitle = ref("");
  const now = useNow({ interval: 60000 });
  watch(historyOpen, value => {
    if (value) historySearch.value = "";
  });

  function resetConversationContext(userChanged: boolean) {
    if (userChanged) options.clearAttachments();
    agent.clear();
    input.value = "";
    reviewOpen.value = historyOpen.value = false;
    renameId.value = "";
    snapshots.clear();
    options.onContextReset();
  }
  watch(input, value => {
    const session = currentSession.value;
    if (!session) return;
    session.draft = value;
    if (!value.trim()) delete session.draftAccountKey;
  }, { flush: "sync" });

  const messages = computed(() => currentSession.value?.messages ?? []);
  const conversationItems = computed(() => {
    const names = new Set<string>();
    return sessions.value
      .filter(session => sessionHasMessages(session) && session.archived === showArchived.value)
      .reverse()
      .map(session => {
        let label = session.title;
        let suffix = 2;
        while (names.has(label)) label = `${session.title}(${suffix++})`;
        names.add(label);
        return {
          key: session.id,
          label,
          updatedAt: session.updatedAt,
          disabled: busy.value
        };
      })
      .reverse()
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .filter(item =>
        item.label
          .toLocaleLowerCase()
          .includes(historySearch.value.trim().toLocaleLowerCase())
      )
      .map(item => ({
        ...item,
        label: h("div", { class: "history-row" }, [
          h("span", { class: "history-title", title: item.label }, item.label),
          h("span", { class: "history-meta" }, [
            h(
              "span",
              {
                class: "history-time",
                title: new Date(item.updatedAt).toLocaleString()
              },
              relativeTime(item.updatedAt)
            ),
            h(Tooltip, { title: showArchived.value ? '恢复会话' : '归档' }, {
              default: () => h(Button, {
                class: 'history-archive',
                type: 'text',
                size: 'small',
                disabled: busy.value,
                'aria-label': showArchived.value ? '恢复会话' : '归档会话',
                onClick: (event: MouseEvent) => {
                  event.stopPropagation();
                  archiveSession(item.key);
                }
              }, { icon: () => h(showArchived.value ? UndoOutlined : InboxOutlined) })
            })
          ])
        ])
      }));
  });
  function relativeTime(timestamp: number) {
    const minutes = Math.max(
      0,
      Math.floor((now.value.getTime() - timestamp) / 60000)
    );
    if (minutes < 1) return "刚刚";
    if (minutes < 60) return `${minutes} 分钟前`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} 小时前`;
    return `${Math.floor(minutes / 1440)} 天前`;
  }
  const snapshots = new Map<string, typeof snapshot.value>();

  const recentSessions = computed(() => sessions.value.filter(s => sessionHasMessages(s) && !s.archived).slice().sort((a,b) => b.updatedAt - a.updatedAt));
  async function archiveSession(id: string) {
    if (busy.value) return;
    const session = sessions.value.find(s => s.id === id);
    if (!session) return;
    try {
      if (activeId.value === id) captureSession();
      await updateSessionMetadata(session, { archived: !session.archived });
      if (activeId.value === id) newConversation();
    } catch (error) {
      message.error(error instanceof Error ? error.message : "更新归档状态失败");
    }
  }
  function renameSession(id: string) {
    if (busy.value) return;
    const session = sessions.value.find(s => s.id === id);
    if (!session) return;
    renameTitle.value = session.title;
    renameId.value = id;
  }
  async function saveSessionTitle() {
    const session = sessions.value.find(s => s.id === renameId.value);
    if (!session || busy.value || !renameTitle.value.trim()) return;
    try {
      await updateSessionMetadata(session, { title: renameTitle.value.trim() });
      renameId.value = "";
    } catch (error) {
      message.error(error instanceof Error ? error.message : "重命名会话失败");
    }
  }

  function confirmDeleteSession(id: string) {
    const session = sessions.value.find(item => item.id === id);
    if (!session || busy.value) return;
    Modal.confirm({
      title: `删除「${session.title}」？`,
      okText: "删除",
      okType: "danger",
      cancelText: "取消",
      async onOk() {
        if (busy.value) return;
        const wasActive = currentSession.value === session;
        try {
          if (!await removeSession(session)) return;
          if (wasActive && !activeId.value) {
            input.value = "";
            agent.clear();
          }
          snapshots.delete(id);
        } catch (error) {
          message.error(error instanceof Error ? error.message : "删除会话失败");
          throw error;
        }
      }
    });
  }

  function captureSession(newManifest = false) {
    const session = currentSession.value;
    if (!session) return;
    session.draft = input.value;
    session.manifest = manifest.value ?? undefined;
    session.applied = applied.value;
    if (newManifest) session.manifestId = uuid(32);
    snapshots.set(session.id, snapshot.value);
  }

  function reply(
    content: string,
    options?:
      | boolean
      | {
          withManifest?: boolean;
          showCheckPageBtn?: boolean;
          verifyCard?: VerifyCardData;
          verifyFingerprint?: string;
          verifyAccountKey?: string;
          lineageCard?: LineageCardData;
          stepReceipt?: StepReceiptData;
          choices?: ChoiceOptionMeta[];
          choiceResolved?: boolean;
          linkagePreview?: LinkagePreviewData;
          needsModelConfig?: boolean;
          streaming?: boolean;
          thinking?: ThinkingTraceData;
          usage?: AgentTurnUsage;
        },
    turn?: { source: ChatMessage; replace?: ChatMessage }
  ): ChatMessage {
    const session = ensureSession();
    session.updatedAt = Date.now();
    const withManifest =
      typeof options === "boolean" ? options : Boolean(options?.withManifest);
    const extraInfo: ChatMessage["extraInfo"] = {};
    if (withManifest && session.manifestId) extraInfo.manifestId = session.manifestId;
    if (typeof options === "object" && options) {
      if (options.showCheckPageBtn) extraInfo.showCheckPageBtn = true;
      if (options.verifyCard) extraInfo.verifyCard = options.verifyCard;
      if (options.verifyFingerprint) {
        extraInfo.verifyFingerprint = options.verifyFingerprint;
      }
      if (options.verifyAccountKey) {
        extraInfo.verifyAccountKey = options.verifyAccountKey;
      }
      if (options.lineageCard) extraInfo.lineageCard = options.lineageCard;
      if (options.stepReceipt) extraInfo.stepReceipt = options.stepReceipt;
      if (options.choices) extraInfo.choices = options.choices;
      if (options.choiceResolved) extraInfo.choiceResolved = true;
      if (options.linkagePreview) extraInfo.linkagePreview = options.linkagePreview;
      if (options.needsModelConfig) extraInfo.needsModelConfig = true;
      if (options.streaming) extraInfo.streaming = true;
      if (options.thinking) extraInfo.thinking = options.thinking;
      if (options.usage) extraInfo.usage = options.usage;
    }
    const msg: ChatMessage = {
      key: turn?.replace?.key ?? uuid(32),
      role: "assistant",
      createdAt: turn?.replace?.createdAt ?? Date.now(),
      content,
      context: turn?.source.context ?? captureContext(),
      inReplyTo: turn?.source.key,
      ...(Object.keys(extraInfo).length ? { extraInfo } : {})
    };
    const replaceKey = turn?.replace?.key;
    const replaceIndex = replaceKey
      ? session.messages.findIndex(item => item.key === replaceKey)
      : -1;
    if (replaceIndex >= 0) {
      session.messages.splice(replaceIndex, 1, msg);
      return session.messages[replaceIndex];
    }
    session.messages.push(msg);
    return session.messages[session.messages.length - 1] ?? msg;
  }

  function newConversation() {
    if (busy.value || (!messages.value.length && !manifest.value)) return;
    captureSession();
    syncSession();
    agent.clear();
    activeId.value = "";
    input.value = "";
    options.resetScroll();
    reviewOpen.value = historyOpen.value = false;
  }

  async function openConversation(id: string) {
    if (busy.value) return;
    captureSession();
    syncSession();
    try {
      if (!await loadSession(id)) return;
    } catch (error) {
      message.error(error instanceof Error ? error.message : "读取会话失败");
      return;
    }
    agent.clear();
    activeId.value = id;
    reviewOpen.value = historyOpen.value = false;
    const session = currentSession.value;
    input.value = session?.draft ?? "";
    options.restoreScroll();
    if (session?.manifest) {
      try {
        const candidates = accounts.accountList.filter((value, index) =>
          (value.save_url || value.uid) && agentAccountKey(value, index) === session.manifestAccountKey
        );
        const target = candidates.length === 1 ? candidates[0] : null;
        agent.review(session.manifest, target ?? null);
        agent.applied = session.applied === true;
        agent.snapshot = snapshots.get(id) ?? null;
        session.manifest = agent.manifest ?? undefined;
      } catch {
        agent.error = "这份历史清单无法恢复，请重新生成";
      }
    }
  }


  return {
    activeId, backendSessions, currentSession, sessionSyncError, ensureSession, retrySessionSync, syncSession,
    busy, input, messages, reviewOpen, historyOpen, historyPanel, historyButton, historySearch, showArchived,
    renameId, renameTitle, conversationItems, relativeTime, recentSessions, archiveSession, renameSession,
    saveSessionTitle, confirmDeleteSession, captureSession, reply, newConversation, openConversation
  };
}
