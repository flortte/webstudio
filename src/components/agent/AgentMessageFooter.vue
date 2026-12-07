<script setup lang="ts">
import { CheckOutlined, CopyOutlined, DatabaseOutlined, EditOutlined, FileTextOutlined, ReloadOutlined, SafetyCertificateOutlined } from "@ant-design/icons-vue";
import type { AgentManifest } from "@/utils/agent-manifest";
import type { ChatMessage } from "./agent-chat-types";

defineProps<{
  item: ChatMessage;
  busy: boolean;
  sameAccount: boolean;
  canRegenerate: boolean;
  manifest: AgentManifest | null;
  manifestId?: string;
  applied: boolean;
  fieldCount: number;
  openPopoverMsgKey: string;
  copied: boolean;
  copiedText: string;
}>();
const emit = defineEmits<{
  "open-review": [];
  "open-check": [];
  "usage-open-change": [open: boolean];
  copy: [content: string];
  edit: [];
  regenerate: [];
}>();

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatShortTime(timestamp: number): string {
  const d = new Date(timestamp);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatFullDateTime(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function formatCompactTokens(total: number): string {
  if (!Number.isFinite(total) || total <= 0) return "0 tok";
  if (total < 1000) return `${Math.round(total)} tok`;
  if (total < 10000) return `${(total / 1000).toFixed(1).replace(/\.0$/, "")}K tok`;
  return `${Math.round(total / 1000)}K tok`;
}

function getMessageCreatedAt(item: ChatMessage): number {
  return item.createdAt || Date.now();
}

function getMessageCopyText(item: ChatMessage): string {
  const msg = item;
  return (
    msg.content ||
    msg.extraInfo?.attachments?.map(att => att.name).join("、") ||
    ""
  );
}
</script>

<template>
  <div class="agent-message-footer">
  <a-button
    v-if="
      manifest &&
      item.extraInfo?.manifestId === manifestId
    "
    class="agent-manifest-entry"
    :aria-label="applied ? '查看已应用清单' : '查看清单'"
    @click="emit('open-review')"
  >
    <FileTextOutlined />
    <span
      >{{ manifest.title
      }}<small>{{ fieldCount }} 个字段</small></span
    >
    <span>{{ applied ? "查看结果" : "查看清单" }}</span>
  </a-button>
  <a-button
    v-if="item.extraInfo?.showCheckPageBtn && !item.extraInfo?.verifyCard"
    size="small"
    class="agent-check-entry"
    @click="emit('open-check')"
  >
    <SafetyCertificateOutlined /> 打开校验结果页
  </a-button>
    <div
      class="agent-message-meta"
      :class="{
        'is-user': item.role === 'user',
        'is-popover-open': openPopoverMsgKey === String(item.key)
      }"
    >
      <a-popover
        v-if="item.extraInfo?.usage"
        trigger="hover"
        placement="topLeft"
        :open="openPopoverMsgKey === String(item.key)"
        @open-change="(val: boolean) => emit('usage-open-change', val)"
      >
        <template #content>
          <div class="agent-usage-popover">
            <div class="agent-usage-pop-head">
              <span><DatabaseOutlined /> 本轮用量</span>
              <strong>{{ item.extraInfo.usage.totalTokens.toLocaleString() }} tok</strong>
            </div>
            <div class="agent-usage-pop-divider" />
            <div class="agent-usage-pop-row">
              <span>提供方 / 模型</span>
              <span class="agent-usage-pop-val">{{ item.extraInfo.usage.provider }} / {{ item.extraInfo.usage.model }}</span>
            </div>
            <div class="agent-usage-pop-row">
              <span>缓存命中</span>
              <span class="agent-usage-pop-val">{{ item.extraInfo.usage.cacheHitRate }}%</span>
            </div>
            <div class="agent-usage-pop-row">
              <span>未缓存输入</span>
              <span class="agent-usage-pop-val">{{ item.extraInfo.usage.uncachedInputTokens.toLocaleString() }} tok</span>
            </div>
            <div class="agent-usage-pop-row">
              <span>缓存读取</span>
              <span class="agent-usage-pop-val">{{ item.extraInfo.usage.cacheReadTokens.toLocaleString() }} tok</span>
            </div>
            <div class="agent-usage-pop-row">
              <span>缓存写入</span>
              <span class="agent-usage-pop-val">{{ item.extraInfo.usage.cacheWriteTokens.toLocaleString() }} tok</span>
            </div>
            <div class="agent-usage-pop-row">
              <span>输出</span>
              <span class="agent-usage-pop-val">
                {{ item.extraInfo.usage.outputTokens.toLocaleString() }} tok
                <template v-if="item.extraInfo.usage.reasoningTokens > 0">
                  （含推理 {{ item.extraInfo.usage.reasoningTokens.toLocaleString() }}）
                </template>
              </span>
            </div>
          </div>
        </template>
        <button type="button" class="agent-usage-pill">
          <DatabaseOutlined />
          <span>用量 {{ formatCompactTokens(item.extraInfo.usage.totalTokens) }}</span>
        </button>
      </a-popover>
      <a-tooltip :title="formatFullDateTime(getMessageCreatedAt(item))">
        <time class="agent-msg-time" :datetime="new Date(getMessageCreatedAt(item)).toISOString()">{{ formatShortTime(getMessageCreatedAt(item)) }}</time>
      </a-tooltip>
      <a-tooltip
        :title="
          copied && copiedText === getMessageCopyText(item)
            ? '已复制'
            : '复制'
        "
      >
        <a-button
          type="text"
          size="small"
          aria-label="复制消息"
          @click="emit('copy', getMessageCopyText(item))"
        >
          <CheckOutlined
            v-if="copied && copiedText === getMessageCopyText(item)"
          />
          <CopyOutlined v-else />
        </a-button>
      </a-tooltip>
      <a-tooltip v-if="item.role === 'user' && sameAccount" title="修改并重新发送">
        <a-button
          type="text"
          size="small"
          :disabled="busy"
          aria-label="修改并重新发送"
          @click="emit('edit')"
        >
          <EditOutlined />
        </a-button>
      </a-tooltip>
      <a-tooltip v-else-if="canRegenerate" title="重新生成">
        <a-button
          type="text"
          size="small"
          :disabled="busy"
          aria-label="重新生成"
          @click="emit('regenerate')"
        >
          <ReloadOutlined />
        </a-button>
      </a-tooltip>
    </div>
  </div>
</template>

<style scoped lang="less">
.agent-message-footer {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  min-width: 0;
  > .ant-btn:first-child {
    margin-top: 6px;
  }
}
.agent-message-meta {
  position: absolute;
  top: 100%;
  left: 0;
  right: auto;
  padding-top: 4px;
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  white-space: nowrap;
  gap: 6px;
  color: var(--agent-muted);
  font-size: 11px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.16s ease;
  z-index: 2;
  .agent-msg-time {
    order: 2;
    cursor: default;
  }
  .agent-usage-pill {
    order: 1;
  }
  &.is-user {
    left: auto;
    right: 0;
    justify-content: flex-end;
    .agent-msg-time { order: -1; }
  }
  .ant-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    padding: 0;
    color: inherit;
    font-size: 12px;
    line-height: 1;
  }
}

.agent-message-meta.is-popover-open {
  opacity: 1;
  pointer-events: auto;
}
.agent-usage-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 20px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--agent-border);
  background: var(--agent-bg);
  color: inherit;
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
  &:hover {
    border-color: #1677ff;
    color: #1677ff;
  }
}
.agent-manifest-entry {
  display: flex;
  align-items: center;
  gap: 10px;
  height: auto;
  width: 100%;
  max-width: 360px;
  padding: 12px;
  text-align: left;
  > span:nth-child(2) {
    flex: 1;
    min-width: 0;
    white-space: normal;
  }
  small {
    display: block;
    color: var(--agent-muted);
    font-size: 12px;
    margin-top: 2px;
  }
  > span:last-child {
    flex: none;
    font-size: 12px;
  }
}

.agent-check-entry {
  align-self: flex-start;
}

:global(.agent-usage-popover) {
  width: 260px;
  font-size: 12px;
  line-height: 1.5;
}
:global(.agent-usage-pop-head) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-weight: 500;
}
:global(.agent-usage-pop-head span) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
:global(.agent-usage-pop-divider) {
  height: 1px;
  background: rgba(128, 128, 128, 0.22);
  margin: 7px 0;
}
:global(.agent-usage-pop-row) {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 2px 0;
  opacity: 0.88;
}
:global(.agent-usage-pop-val) {
  text-align: right;
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}
</style>
