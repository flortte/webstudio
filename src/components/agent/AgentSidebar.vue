<!-- Agent 侧栏交互入口。 -->
<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, ref, toRef, watch } from "vue";
import { useClipboard, useStorage } from "@vueuse/core";
import { storeToRefs } from "pinia";
import { Attachments, Bubble, Conversations, Sender, Welcome, XProvider, type BubbleListRef } from "ant-design-x-vue";
import {
  ArrowDownOutlined, ArrowLeftOutlined, CloseCircleFilled, EllipsisOutlined,
  FileExcelFilled, FilePdfFilled, FileTextOutlined, FileWordFilled,
  HistoryOutlined, InboxOutlined, PaperClipOutlined, PlusOutlined, SafetyCertificateOutlined, SearchOutlined
} from "@ant-design/icons-vue";
import { Button, message, theme } from "ant-design-vue";
import { AccountDto } from "@/model/account-model";
import { useAccountListStore } from "@/store/modules/account";
import { useAgentStore } from "@/store/modules/agent";
import { useAppStore } from "@/store/modules/app";
import { resolveCurrentLoginUser } from "@/utils/agent-model-config";
import { uuid } from "@/utils/uuid";
import AgentManifestReviewModal from "./AgentManifestReviewModal.vue";
import AgentMessageContent from "./AgentMessageContent.vue";
import AgentMessageFooter from "./AgentMessageFooter.vue";
import AgentVerifyFixModal from "./AgentVerifyFixModal.vue";
import { asChatMessage } from "./agent-chat-types";
import { ATTACHMENT_ACCEPT, formatFileSize, getFileVisual, useAgentAttachments } from "./useAgentAttachments";
import { useAgentChangeActions } from "./useAgentChangeActions";
import { useAgentConversation } from "./useAgentConversation";
import { useAgentNavigation } from "./useAgentNavigation";
import { useAgentTurns } from "./useAgentTurns";
import { useAgentVerification } from "./useAgentVerification";

const props = defineProps<{
  selection?: { name: string; type: string } | null;
  userName?: string;
}>();
const emit = defineEmits<{ changed: []; openConfig: [] }>();
const accounts = useAccountListStore();
const agent = useAgentStore();
const app = useAppStore();
const { token } = theme.useToken();
const open = defineModel<boolean>("open", { default: false });
const { manifest, applied, error } = storeToRefs(agent);
const chatStreaming = ref(false);
const activeUserName = computed(() =>
  (props.userName ?? resolveCurrentLoginUser()).trim()
);
const selection = toRef(props, "selection");
const navigation = useAgentNavigation(selection);
const { account, accountKey, currentModule, isMessageForCurrentAccount, openCheckResultPage,
  jumpToOverviewCatalog, jumpToAccountModule, jumpToDiffTarget } = navigation;
const onChanged = () => emit("changed");

const chatContainer = ref<HTMLElement | null>(null);
const bubbleListRef = ref<BubbleListRef | null>(null);
const senderWrapRef = ref<HTMLElement | null>(null);
const showScrollBottom = ref(false);
const hasUnreadBelow = ref(false);
const conversation = useAgentConversation({
  navigation,
  open,
  activeUserName,
  chatStreaming,
  clearAttachments: () => attachments.clearAttachments(),
  onContextReset() {
    verification.resetFixPreview();
    turns.resetTurnContext();
  },
  resetScroll() {
    showScrollBottom.value = false;
    hasUnreadBelow.value = false;
  },
  restoreScroll() {
    scrollToBottom(false);
    nextTick(updateScrollState);
  }
});
const {
  activeId, backendSessions, currentSession, sessionSyncError, retrySessionSync, busy, input, messages,
  reviewOpen, historyOpen, historyPanel, historyButton, historySearch, showArchived, renameId, renameTitle,
  conversationItems, relativeTime, recentSessions, archiveSession, renameSession, saveSessionTitle,
  confirmDeleteSession, newConversation, openConversation
} = conversation;

const attachments = useAgentAttachments({ busy, accountKey, onAdded: focusSenderInput });
const {
  pendingAttachments, dragOverFooter, handleBeforeUpload, handlePasteFiles, handleSenderPaste, handleDropFiles,
  removePendingAttachment, getAttachmentPreviewUrl, restoreAttachments
} = attachments;
const actions = useAgentChangeActions({ navigation, conversation, chatStreaming, onChanged });
const {
  applyChoiceOption, canUndoStepReceipt, canConfirmLinkage, confirmLinkagePreview, cancelLinkagePreview,
  undoStepFromMessage, reapplyStepFromMessage, applyManifest, renameManifestCatalog, setManifestFieldRequired
} = actions;
const verification = useAgentVerification({ navigation, conversation, activeUserName, onChanged });
const {
  verifyBusy, fixPreviewOpen, fixPreview, fixStale, fixFilter, fixCrossAccount, filteredFixItems, selectedFixCount,
  openFixPlan, regenerateFixPlan, confirmFixPreview, setFixChecked
} = verification;
const turns = useAgentTurns({
  activeUserName, chatStreaming, selection, navigation, conversation, attachments, actions, verification
});
const {
  cancelAll, submit, getThinkingElapsed, canRegenerateAssistant, regenerateAssistantMessage,
  askAiToExplainVerifyCard, askAiToRepairLinkagePreview
} = turns;

function rerunVerifyFromModal() {
  verification.prepareVerificationRerun();
  void submit("账套校验");
}

const openPopoverMsgKey = ref("");
const { copy, copied, isSupported, text: copiedText } = useClipboard({
  legacy: true
});
async function copyMessage(content: string) {
  if (!isSupported.value) {
    message.error("当前环境不支持复制，请手动复制");
    return;
  }
  try {
    await copy(content);
  } catch {
    message.error('复制失败，请重试');
  }
}

const roles = {
  user: { placement: "end" as const },
  assistant: { placement: "start" as const }
};

const attachmentTrigger = computed(() =>
  h(
    Button,
    {
      type: "text",
      shape: "circle",
      disabled: busy.value,
      "aria-label": "上传文档或图片（≤10MB）",
      title: "上传文档或图片（Word / PDF / Excel / JSON / 图片，≤10MB）"
    },
    { icon: () => h(PaperClipOutlined) }
  )
);
const fieldCount = computed(
  () =>
    manifest.value?.catalog.modules.reduce(
      (total, module) =>
        total +
        module.groups.reduce((count, group) => count + group.fields.length, 0),
      0
    ) ?? 0
);
const DEFAULT_SIDEBAR_WIDTH = 440;
const MIN_SIDEBAR_WIDTH = 380;
const MAX_SIDEBAR_WIDTH = 680;
const storedSidebarWidth = useStorage<number>(
  "studio-agent-width",
  DEFAULT_SIDEBAR_WIDTH
);
const sidebarWidth = computed(() =>
  Math.min(
    MAX_SIDEBAR_WIDTH,
    Math.max(
      MIN_SIDEBAR_WIDTH,
      Number(storedSidebarWidth.value) || DEFAULT_SIDEBAR_WIDTH
    )
  )
);
const resizing = ref(false);
let cleanupResize: (() => void) | null = null;

function startResize(event: MouseEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  cleanupResize?.();
  const startX = event.clientX;
  const startWidth = sidebarWidth.value;
  const maxAllowed = Math.min(
    MAX_SIDEBAR_WIDTH,
    Math.max(MIN_SIDEBAR_WIDTH, Math.floor(window.innerWidth * 0.58))
  );
  resizing.value = true;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";

  const onMove = (moveEvent: MouseEvent) => {
    const next = Math.round(startWidth + (startX - moveEvent.clientX));
    storedSidebarWidth.value = Math.min(
      maxAllowed,
      Math.max(MIN_SIDEBAR_WIDTH, next)
    );
  };
  const onUp = () => {
    cleanupResize?.();
  };

  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
  cleanupResize = () => {
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    resizing.value = false;
    cleanupResize = null;
  };
}

function resetSidebarWidth() {
  storedSidebarWidth.value = DEFAULT_SIDEBAR_WIDTH;
}

onBeforeUnmount(() => cleanupResize?.());

const style = computed(() => ({
  "--agent-bg": token.value.colorBgContainer,
  "--agent-border": token.value.colorBorderSecondary,
  "--agent-muted": token.value.colorTextSecondary,
  color: token.value.colorText
}));

function getChatScrollBox(e?: Event): HTMLElement | null {
  const fromEvent = e?.currentTarget;
  if (fromEvent instanceof HTMLElement) return fromEvent;
  return bubbleListRef.value?.scrollBoxNativeElement ?? chatContainer.value;
}

function updateScrollState(e?: Event) {
  const el = getChatScrollBox(e);
  if (!el || !messages.value.length) {
    showScrollBottom.value = false;
    hasUnreadBelow.value = false;
    return;
  }
  const isReversed = el.classList.contains("ant-bubble-list-autoscroll");
  const distFromBottom = isReversed
    ? Math.abs(el.scrollTop)
    : el.scrollHeight - el.scrollTop - el.clientHeight;
  const away = distFromBottom > 80;
  showScrollBottom.value = away;
  if (!away) hasUnreadBelow.value = false;
}

function scrollToBottom(smooth = true) {
  nextTick(() => {
    if (bubbleListRef.value) {
      bubbleListRef.value.scrollTo({
        top: "bottom",
        behavior: smooth ? "smooth" : "auto"
      });
      hasUnreadBelow.value = false;
      if (!smooth) showScrollBottom.value = false;
      return;
    }
    const el = chatContainer.value;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? "smooth" : "auto"
    });
    hasUnreadBelow.value = false;
    if (!smooth) showScrollBottom.value = false;
  });
}

watch(
  () => messages.value.length,
  (nextLen, prevLen) => {
    if (!nextLen) {
      showScrollBottom.value = false;
      hasUnreadBelow.value = false;
      return;
    }
    const last = messages.value[nextLen - 1];
    if (!showScrollBottom.value || last?.role === "user") {
      scrollToBottom((prevLen ?? 0) > 0);
    } else if (nextLen > (prevLen ?? 0)) {
      hasUnreadBelow.value = true;
    }
  }
);

watch(
  () => {
    const last = messages.value[messages.value.length - 1];
    return `${last?.content || ""}|${last?.extraInfo?.thinking?.reasoningText || ""}|${last?.extraInfo?.thinking?.stage || ""}`;
  },
  () => {
    if (chatStreaming.value && !showScrollBottom.value) {
      scrollToBottom(false);
    }
  }
);

watch(open, value => {
  if (value && messages.value.length) {
    nextTick(updateScrollState);
  }
});

function focusSenderInput() {
  nextTick(() => {
    const el = senderWrapRef.value?.querySelector("textarea");
    if (!el) return;
    el.focus();
    const len = el.value.length;
    el.setSelectionRange(len, len);
    el.scrollTop = el.scrollHeight;
  });
}

function prefillPrompt(text: string) {
  if (busy.value) return;
  input.value = text;
  focusSenderInput();
}

function editUserMessage(rawItem: unknown) {
  const item = asChatMessage(rawItem);
  if (busy.value || !currentSession.value || !isMessageForCurrentAccount(item)) return;
  input.value = item.content;
  currentSession.value.draftAccountKey = accountKey.value;
  if (item.extraInfo?.attachments && !restoreAttachments(item.extraInfo.attachments)) {
    message.warning("部分原附件无法恢复，请重新添加后再发送");
  }
  focusSenderInput();
}

function toggleThinking(item: unknown) {
  const trace = asChatMessage(item).extraInfo?.thinking;
  if (!trace) return;
  trace.collapsed = !trace.collapsed;
}

function toggleCostExpanded(item: unknown) {
  const msg = asChatMessage(item);
  if (!msg.extraInfo) msg.extraInfo = {};
  msg.extraInfo.costExpanded = !msg.extraInfo.costExpanded;
}

function toggleCallsExpanded(item: unknown) {
  const msg = asChatMessage(item);
  if (!msg.extraInfo) msg.extraInfo = {};
  msg.extraInfo.callsExpanded = !msg.extraInfo.callsExpanded;
}

function onUsagePopoverChange(msgKey: string | number, visible: boolean) {
  const normalized = String(msgKey);
  if (visible) {
    openPopoverMsgKey.value = normalized;
  } else if (openPopoverMsgKey.value === normalized) {
    openPopoverMsgKey.value = "";
  }
}

async function createAccount() {
  const demo = AccountDto.create();
  demo.uid = uuid(32);
  accounts.setAccountList("add", demo, undefined, false);
  if (!(await agent.saveCurrent())) agent.error = "账套已创建，但缓存写入失败";
  accounts.selectLeft("space", false);
  accounts.changeRoute();
  emit("changed");
}
</script>

<template>
  <XProvider :key="app.darkMode" :theme="app.themeConfig">
    <div
      v-show="open"
      class="agent-shell"
      :class="{ 'is-resizing': resizing }"
      :style="style"
    >
      <div
        class="agent-splitter-bar"
        role="separator"
        aria-orientation="vertical"
        aria-label="拖动调整助手宽度，双击恢复默认"
        title="拖动调整宽度，双击恢复默认"
        @mousedown="startResize"
        @dblclick="resetSidebarWidth"
      />
      <div
        class="agent-dock"
        :style="[style, { width: `${sidebarWidth}px` }]"
      >
        <Transition name="agent">
        <aside
          v-if="open"
          id="agent-sidebar"
          class="agent-panel"
          :style="style"
          aria-label="AI 助手"
        >
          <header class="agent-header">
            <div class="agent-header-heading">
              <a-tooltip v-if="messages.length" title="返回会话列表">
                <a-button class="agent-back" type="text" aria-label="返回会话列表" :disabled="busy" @click="newConversation"><ArrowLeftOutlined /></a-button>
              </a-tooltip>
              <a-tooltip :title="messages.length ? currentSession?.title : undefined">
                <strong class="agent-header-title">{{ messages.length ? currentSession?.title : 'AI 助手' }}</strong>
              </a-tooltip>
            </div>
            <div class="agent-header-actions">
              <a-dropdown v-if="messages.length" :trigger="['click']">
                <a-tooltip title="更多操作"><a-button type="text" aria-label="更多操作" :disabled="busy"><EllipsisOutlined /></a-button></a-tooltip>
                <template #overlay>
                  <a-menu>
                    <a-menu-item key="rename" @click="renameSession(activeId)">重命名</a-menu-item>
                    <a-menu-item key="delete" danger @click="confirmDeleteSession(activeId)">删除会话</a-menu-item>
                  </a-menu>
                </template>
              </a-dropdown>
              <a-tooltip title="新建会话">
<a-button
                type="text"
                aria-label="新建会话"
                :disabled="busy"
                @click="newConversation"
                ><PlusOutlined
              /></a-button>
</a-tooltip>
                <a-tooltip title="历史会话">
<a-button
                  ref="historyButton"
                  :aria-expanded="historyOpen"
                  @click="historyOpen = !historyOpen"
                  type="text"
                  aria-label="历史会话"
                  :disabled="!account || busy"
                  ><HistoryOutlined
                /></a-button>
</a-tooltip>

              <a-tooltip title="收起 AI 助手">
                <a-button
                  type="text"
                  aria-label="收起 AI 助手"
                  @click="open = false"
                >
                  <span role="img" class="anticon" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      width="1em"
                      height="1em"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fill-rule="evenodd"
                        clip-rule="evenodd"
                        d="M5 3h14a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm0 2a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h9.5V5H5Z"
                      />
                    </svg>
                  </span>
                </a-button>
              </a-tooltip>
            </div>
          </header>
          <a-alert v-if="backendSessions && sessionSyncError" type="warning" :message="sessionSyncError" show-icon>
            <template #action><a-button size="small" :disabled="busy" @click="retrySessionSync">重试</a-button></template>
          </a-alert>
          <div class="agent-history-anchor">
            <Transition name="agent-history-pop">
                  <div v-if="historyOpen" ref="historyPanel" class="agent-history" role="region" aria-label="历史会话">
                    <label class="agent-history-search">
                      <SearchOutlined aria-hidden="true" />
                      <input v-model="historySearch" type="text" placeholder="搜索最近聊天" aria-label="搜索最近聊天" @keydown.esc="historyOpen = false" />
                    </label>
                    <Conversations
                    class="agent-history-list"
                      v-if="conversationItems.length"
                      :items="conversationItems"
                      :active-key="activeId"
                      @active-change="openConversation"
                    />
                    <div v-else class="agent-history-empty" role="status">{{ historySearch.trim() ? "未找到聊天" : showArchived ? "暂无已归档聊天" : "暂无聊天" }}</div>
                    <button class="agent-history-filter" type="button" :aria-pressed="showArchived" @click="showArchived = !showArchived">{{ showArchived ? '返回最近聊天' : '查看已归档' }}</button>
                  </div>
            </Transition>
          </div>
          <a-alert
            v-if="error && !reviewOpen"
            :message="error"
            type="error"
            show-icon
            closable
            @close="agent.error = ''"
          />
          <div v-if="!account" class="agent-empty">
            <Welcome title="你好，有什么可以帮你？" />
            <a-button type="primary" @click="createAccount">创建账套</a-button>
          </div>
          <template v-else>
            <div class="agent-chat-wrap">
              <div ref="chatContainer" class="agent-chat" @scroll="updateScrollState">
                <div v-if="!messages.length && !recentSessions.length" class="agent-start" role="status">
                  <div class="agent-start-inner">
                    <h2>你好，我是你的账套助手</h2>
                    <p>告诉我你想调整或搭建的内容，我会先做校验再写入，并支持随时撤销。</p>
                    <div class="agent-start-prompts">
                      <button
                        type="button"
                        class="agent-start-chip"
                        :disabled="busy"
                        @click="submit('账套概览')"
                      >
                        <span>查看当前账套的模块与字典概览</span>
                        <span class="agent-start-arrow">→</span>
                      </button>
                      <button
                        type="button"
                        class="agent-start-chip"
                        :disabled="busy"
                        @click="
                          prefillPrompt(
                            currentModule
                              ? '在当前模块新增一个非必填的备注字段'
                              : '在「」中新增一个非必填的备注字段'
                          )
                        "
                      >
                        <span>{{
                          currentModule
                            ? `在「${currentModule.name}」新增一个备注字段`
                            : "在指定模块新增一个备注字段"
                        }}</span>
                        <span class="agent-start-arrow">→</span>
                      </button>
                      <button
                        type="button"
                        class="agent-start-chip"
                        :disabled="busy"
                        @click="prefillPrompt('当前模块被哪些模块引用？')"
                      >
                        <span>检查当前模块被哪些地方引用</span>
                        <span class="agent-start-arrow">→</span>
                      </button>
                    </div>
                  </div>
                </div>
              <section v-else-if="!messages.length" class="agent-recent">
                <span class="agent-muted">聊天</span>
                <div v-for="session in recentSessions.slice(0, 5)" :key="session.id" class="agent-session-row">
                  <a-button type="text" class="agent-session-title" :disabled="busy" @click="openConversation(session.id)"><span class="agent-session-label">{{ session.title }}</span></a-button>
                  <div class="history-meta">
                    <span class="history-time">{{ relativeTime(session.updatedAt) }}</span>
                    <a-tooltip title="归档"><a-button class="history-archive" type="text" size="small" :disabled="busy" aria-label="归档会话" @click="archiveSession(session.id)"><InboxOutlined /></a-button></a-tooltip>
                  </div>
                </div>
                <a-button v-if="recentSessions.length > 5" class="agent-view-all" type="text" size="small" @click="showArchived = false; historyOpen = true">查看全部（{{ recentSessions.length }}）</a-button>
              </section>
              <Bubble.List
                v-else
                ref="bubbleListRef"
                :items="messages"
                :roles="roles"
                :on-scroll="updateScrollState"
              >
                <template #content="{ item }">
                  <AgentMessageContent
                    :item="asChatMessage(item)"
                    :account-key="accountKey"
                    :busy="busy"
                    :chat-streaming="chatStreaming"
                    :same-account="isMessageForCurrentAccount(item)"
                    :can-confirm="canConfirmLinkage(item)"
                    :can-undo="canUndoStepReceipt(item)"
                    :thinking-elapsed="getThinkingElapsed(item)"
                    :get-attachment-preview-url="getAttachmentPreviewUrl"
                    @toggle-thinking="toggleThinking(item)"
                    @toggle-cost="toggleCostExpanded(item)"
                    @toggle-calls="toggleCallsExpanded(item)"
                    @open-fix-plan="openFixPlan(item)"
                    @explain-verification="askAiToExplainVerifyCard(item)"
                    @open-check="openCheckResultPage(item)"
                    @jump-to-catalog="jumpToOverviewCatalog(item, $event)"
                    @jump-to-module="jumpToAccountModule(item, $event)"
                    @open-config="emit('openConfig')"
                    @apply-choice="applyChoiceOption(item, $event)"
                    @jump-to-diff="jumpToDiffTarget(item, $event)"
                    @confirm-linkage="confirmLinkagePreview(item)"
                    @repair-linkage="askAiToRepairLinkagePreview(item)"
                    @cancel-linkage="cancelLinkagePreview(item)"
                    @undo-step="undoStepFromMessage(item)"
                    @reapply-step="reapplyStepFromMessage(item)"
                  />
                </template>
                <template #footer="{ item }">
                  <AgentMessageFooter
                    :item="asChatMessage(item)"
                    :busy="busy"
                    :same-account="isMessageForCurrentAccount(item)"
                    :can-regenerate="canRegenerateAssistant(item)"
                    :manifest="manifest"
                    :manifest-id="currentSession?.manifestId"
                    :applied="applied"
                    :field-count="fieldCount"
                    :open-popover-msg-key="openPopoverMsgKey"
                    :copied="copied"
                    :copied-text="copiedText"
                    @open-review="reviewOpen = true"
                    @open-check="openCheckResultPage()"
                    @usage-open-change="onUsagePopoverChange(item.key, $event)"
                    @copy="copyMessage"
                    @edit="editUserMessage(item)"
                    @regenerate="regenerateAssistantMessage(item)"
                  />
                </template>
              </Bubble.List>
              </div>
              <Transition name="agent-scroll-pop">
                <div v-if="showScrollBottom && messages.length" class="agent-scroll-bottom-anchor">
                  <button
                    type="button"
                    class="agent-scroll-bottom-btn"
                    :class="{ 'has-unread': hasUnreadBelow }"
                    aria-label="回到底部查看最新对话"
                    title="回到底部"
                    @click="scrollToBottom(true)"
                  >
                    <ArrowDownOutlined class="agent-scroll-arrow" />
                    <span v-if="hasUnreadBelow" class="agent-scroll-dot" />
                  </button>
                </div>
              </Transition>
            </div>
            <footer
              class="agent-footer"
              :class="{ 'is-dragover': dragOverFooter }"
              @dragover.prevent="dragOverFooter = true"
              @dragleave.self="dragOverFooter = false"
              @drop.prevent="handleDropFiles"
            >
              <div class="agent-tools">
                <a-button
                  size="small"
                  :loading="verifyBusy"
                  :disabled="busy"
                  @click="submit('账套校验')"
                  ><SafetyCertificateOutlined /> 账套校验</a-button
                >
              </div>
              <div ref="senderWrapRef" class="agent-sender-wrap">
                <Sender
                  :value="input"
                  :loading="busy"
                  :send-disabled="busy || (!input.trim() && !pendingAttachments.length)"
                  placeholder="输入你的需求，支持粘贴或上传文档与图片…"
                  @change="value => (input = value)"
                  @submit="submit"
                  @cancel="cancelAll"
                  @paste-file="handlePasteFiles"
                  @paste="handleSenderPaste"
                >
                  <template #header>
                    <Sender.Header
                      :open="pendingAttachments.length > 0"
                      :closable="false"
                      :styles="{ content: { padding: 0 } }"
                    >
                      <div class="agent-square-strip">
                        <a-image-preview-group>
                          <div
                            v-for="att in pendingAttachments"
                            :key="att.id"
                            class="agent-square-card"
                            :class="{ 'is-img': att.kind === 'image' && att.previewUrl }"
                          >
                            <a-image
                              v-if="att.kind === 'image' && att.previewUrl"
                              :src="att.previewUrl"
                              :alt="att.name"
                              :preview="{ mask: false }"
                              class="agent-square-img"
                            />
                            <a-tooltip v-else :title="`${att.name}（${formatFileSize(att.size)}）`">
                              <div class="agent-square-doc">
                                <div class="agent-square-doc-body">
                                  <span
                                    class="agent-square-doc-icon"
                                    :style="{ color: getFileVisual(att.kind).color }"
                                  >
                                    <FileWordFilled v-if="att.kind === 'word'" />
                                    <FilePdfFilled v-else-if="att.kind === 'pdf'" />
                                    <FileExcelFilled v-else-if="att.kind === 'excel'" />
                                    <FileTextOutlined v-else />
                                  </span>
                                  <span class="agent-square-doc-size">{{ formatFileSize(att.size) }}</span>
                                </div>
                                <div class="agent-square-doc-foot">
                                  <span class="agent-square-foot-name">{{ att.name }}</span>
                                </div>
                              </div>
                            </a-tooltip>
                            <button
                              type="button"
                              class="agent-square-remove"
                              aria-label="移除附件"
                              @click.stop="removePendingAttachment(att.id)"
                            >
                              <CloseCircleFilled />
                            </button>
                          </div>
                        </a-image-preview-group>
                      </div>
                    </Sender.Header>
                  </template>
                  <template #prefix>
                    <Attachments
                      :accept="ATTACHMENT_ACCEPT"
                      multiple
                      :items="[]"
                      :before-upload="handleBeforeUpload"
                      :disabled="busy"
                      :children="attachmentTrigger"
                    />
                  </template>
                </Sender>
              </div>
            </footer>
          </template>
        </aside>
      </Transition>
      </div>
    </div>
    <a-modal :open="!!renameId" title="重命名会话" :ok-button-props="{ disabled: busy || !renameTitle.trim() }" @ok="saveSessionTitle" @cancel="renameId = ''">
      <a-input v-model:value="renameTitle" :maxlength="80" aria-label="会话名称" @press-enter="saveSessionTitle" />
    </a-modal>
    <AgentManifestReviewModal
      v-if="manifest"
      v-model:open="reviewOpen"
      :manifest="manifest"
      :applied="applied"
      :busy="busy"
      :error="error"
      :theme-style="style"
      @rename-catalog="renameManifestCatalog"
      @set-required="setManifestFieldRequired"
      @apply="applyManifest"
    />
    <AgentVerifyFixModal
      v-if="fixPreview"
      v-model:open="fixPreviewOpen"
      v-model:filter="fixFilter"
      :fix-preview="fixPreview"
      :account-name="account?.name"
      :fix-cross-account="fixCrossAccount"
      :fix-stale="fixStale"
      :filtered-fix-items="filteredFixItems"
      :selected-fix-count="selectedFixCount"
      :busy="busy"
      :theme-style="style"
      @set-checked="setFixChecked"
      @rerun-verify="rerunVerifyFromModal"
      @open-check="openCheckResultPage()"
      @regenerate="regenerateFixPlan"
      @confirm="confirmFixPreview"
    />
  </XProvider>
</template>

<style src="./AgentSidebar.less" scoped lang="less"></style>
