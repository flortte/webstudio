<script setup lang="ts">
import {
  FileExcelFilled, FileImageOutlined, FilePdfFilled, FileTextOutlined, FileWordFilled,
  FolderOutlined, LoadingOutlined, RightOutlined, SafetyCertificateOutlined, SearchOutlined,
  SettingOutlined, ToolOutlined
} from "@ant-design/icons-vue";
import type { ActionDiffItem } from "@/utils/agent-executor";
import type { OverviewCatalogItem } from "@/utils/agent-lineage";
import AgentMarkdown from "./AgentMarkdown.vue";
import AgentMessageActions from "./AgentMessageActions.vue";
import { formatFileSize, getFileVisual } from "./useAgentAttachments";
import type { ChatMessage, ChoiceOptionMeta } from "./agent-chat-types";

defineProps<{
  item: ChatMessage;
  accountKey: string;
  busy: boolean;
  chatStreaming: boolean;
  sameAccount: boolean;
  canConfirm: boolean;
  canUndo: boolean;
  thinkingElapsed: number;
  getAttachmentPreviewUrl: (id: string) => string | undefined;
}>();
const emit = defineEmits<{
  "toggle-thinking": [];
  "toggle-cost": [];
  "toggle-calls": [];
  "open-fix-plan": [];
  "explain-verification": [];
  "open-check": [];
  "jump-to-catalog": [catalog: OverviewCatalogItem];
  "jump-to-module": [module: { rid?: string; name: string; section?: "fill" | "link" | "query"; groupRid?: string }];
  "open-config": [];
  "apply-choice": [choice: ChoiceOptionMeta];
  "jump-to-diff": [diff: ActionDiffItem];
  "confirm-linkage": [];
  "repair-linkage": [];
  "cancel-linkage": [];
  "undo-step": [];
  "reapply-step": [];
}>();

function formatCostAmount(value: number, currency = "¥"): string {
  const symbol = currency || "¥";
  if (!Number.isFinite(value) || value <= 0) return `${symbol}0`;
  if (value < 0.0001) return `${symbol}<0.0001`;
  return `${symbol}${value.toFixed(4)}`;
}

function formatUnitPrice(value: number, currency = "¥"): string {
  const symbol = currency || "¥";
  if (!Number.isFinite(value)) return `${symbol}0`;
  return `${symbol}${Number(value.toFixed(6))}`;
}

function costKindLabel(
  kind: "input" | "output" | "cacheRead" | "cacheWrite"
): string {
  switch (kind) {
    case "input":
      return "输入";
    case "output":
      return "输出";
    case "cacheRead":
      return "缓存读取";
    case "cacheWrite":
      return "缓存写入";
  }
}
</script>

<template>
  <div
    v-if="item.role === 'assistant' && item.extraInfo?.thinking"
    class="agent-thinking-box"
  >
    <button
      type="button"
      class="agent-thinking-toggle"
      @click="emit('toggle-thinking')"
    >
      <LoadingOutlined
        v-if="item.extraInfo?.streaming"
        class="agent-thinking-spin"
      />
      <span>
        <template v-if="item.extraInfo?.streaming">
          {{ item.extraInfo.thinking.stage || "正在思考" }}
          <template v-if="item.extraInfo.thinking.toolTraces?.length">
            · 已调 {{ item.extraInfo.thinking.toolTraces.length }} 次工具
          </template>
          · 已用时 {{ thinkingElapsed }} 秒
        </template>
        <template v-else>
          已完成
          <template v-if="item.extraInfo.thinking.toolTraces?.length">
            （检索 {{ item.extraInfo.thinking.toolTraces.length }} 次）
          </template>
          ，用时 {{ thinkingElapsed }} 秒
        </template>
      </span>
      <RightOutlined
        class="agent-chevron"
        :class="{ 'is-open': item.extraInfo?.thinking?.collapsed === false }"
      />
    </button>
    <div
      v-if="item.extraInfo?.thinking?.collapsed === false"
      class="agent-thinking-panel"
    >
      <div
        v-if="item.extraInfo.thinking.steps.length"
        class="agent-thinking-steps"
      >
        <span
          v-for="(st, idx) in item.extraInfo.thinking.steps"
          :key="`${st.stage}-${idx}`"
          class="agent-thinking-step"
          :class="{
            'is-active':
              item.extraInfo?.streaming &&
              idx === item.extraInfo.thinking.steps.length - 1
          }"
        >
          {{ st.atSec }}s · {{ st.stage }}
        </span>
      </div>
      <div
        v-if="item.extraInfo.thinking.toolTraces?.length"
        class="agent-tool-trace-list"
      >
        <div
          v-for="(tt, tIdx) in item.extraInfo.thinking.toolTraces"
          :key="`${tt.id}-${tIdx}`"
          class="agent-tool-trace-row"
        >
          <span class="agent-tool-trace-round">R{{ tt.round }}</span>
          <span class="agent-tool-trace-label">{{ tt.label }}</span>
          <span class="agent-tool-trace-summary">{{ tt.summary }}</span>
          <span class="agent-tool-trace-time">{{ tt.durationMs }}ms</span>
        </div>
      </div>
      <pre
        v-if="item.extraInfo.thinking.reasoningText"
        class="agent-reasoning-body"
      >{{ item.extraInfo.thinking.reasoningText }}</pre>
      <div
        v-else-if="item.extraInfo?.streaming && !item.content"
        class="agent-thinking-wait"
      >
        正在等待模型返回思考或响应内容…
      </div>
    </div>
  </div>
  <div v-if="item.extraInfo?.verifyCard" class="agent-card">
    <div class="agent-card-head">
      <strong>{{ item.extraInfo.verifyCard.accountName }} 校验结果</strong>
      <div class="agent-card-badges">
        <a-tag :color="item.extraInfo.verifyCard.totalErrors ? 'error' : 'success'">
          {{ item.extraInfo.verifyCard.totalErrors }} 报错
        </a-tag>
        <a-tag :color="item.extraInfo.verifyCard.totalWarnings ? 'warning' : 'default'">
          {{ item.extraInfo.verifyCard.totalWarnings }} 警告
        </a-tag>
      </div>
    </div>
    <div class="agent-verify-grid">
      <div
        v-for="cat in item.extraInfo.verifyCard.categories"
        :key="cat.key"
        class="agent-verify-row"
      >
        <span>{{ cat.label }}</span>
        <span>
          <em :class="{ 'is-error': cat.errors > 0 }">{{ cat.errors }} 报错</em>
          <i> / </i>
          <em :class="{ 'is-warn': cat.warnings > 0 }">{{ cat.warnings }} 警告</em>
        </span>
      </div>
    </div>
    <div class="agent-card-actions">
      <a-button
        v-if="item.extraInfo.verifyCard.totalErrors + item.extraInfo.verifyCard.totalWarnings > 0"
        :type="item.extraInfo.fixPlan?.applied ? 'default' : 'primary'"
        size="small"
        @click="emit('open-fix-plan')"
      >
        <ToolOutlined /> {{ item.extraInfo?.fixPlan?.applied ? '查看已确认方案' : '查看修复方案' }}
      </a-button>
      <a-button
        v-if="item.extraInfo.verifyCard.totalErrors + item.extraInfo.verifyCard.totalWarnings > 0"
        size="small"
        :disabled="busy"
        @click="emit('explain-verification')"
      >
        <SearchOutlined /> AI 排查解读
      </a-button>
      <a-button
        size="small"
        @click="emit('open-check')"
      >
        <SafetyCertificateOutlined /> 打开校验结果页
      </a-button>
    </div>
  </div>
  <div v-else-if="item.extraInfo?.lineageCard" class="agent-card">
    <div class="agent-card-head">
      <strong>{{ item.extraInfo.lineageCard.title }}</strong>
      <span class="agent-card-sub">{{ item.extraInfo.lineageCard.subtitle }}</span>
    </div>
    <div class="agent-meta-chips">
      <span
        v-for="m in item.extraInfo.lineageCard.meta"
        :key="m"
        class="agent-chip"
      >{{ m }}</span>
    </div>
    <div
      v-if="
        item.extraInfo.lineageCard.kind !== 'overview' ||
        !item.extraInfo.lineageCard.catalogs?.length
      "
      class="agent-card-section"
    >
      <div class="agent-card-label">{{ item.extraInfo.lineageCard.upstreamTitle }}</div>
      <p>{{ item.extraInfo.lineageCard.upstreamSummary }}</p>
    </div>
    <div class="agent-card-section">
      <div class="agent-card-label">{{ item.extraInfo.lineageCard.downstreamTitle }}</div>
      <p>{{ item.extraInfo.lineageCard.downstreamSummary }}</p>
      <div
        v-if="item.extraInfo.lineageCard.catalogs?.length"
        class="agent-overview-list"
      >
        <div
          v-for="cat in item.extraInfo.lineageCard.catalogs"
          :key="cat.rid || cat.name"
          class="agent-overview-group"
        >
          <button
            type="button"
            class="agent-overview-folder"
            :title="`跳转至业务空间「${cat.name}」`"
            @click="emit('jump-to-catalog', cat)"
          >
            <span class="agent-overview-folder-name">
              <FolderOutlined />
              <span>{{ cat.name }}</span>
            </span>
            <span class="agent-overview-folder-meta">
              {{ cat.modules.length }} 个模块 →
            </span>
          </button>
          <div v-if="cat.modules.length" class="agent-overview-mods">
            <button
              v-for="mod in cat.modules"
              :key="mod.rid || mod.name"
              type="button"
              class="agent-overview-mod"
              :title="`${mod.name}（${mod.fieldCount} 个字段）· 点击跳转`"
              @click="emit('jump-to-module', mod)"
            >
              {{ mod.name }}
            </button>
          </div>
          <div v-else class="agent-overview-empty">暂无模块</div>
        </div>
      </div>
      <div
        v-else-if="item.extraInfo.lineageCard.downstreamItems.length"
        class="agent-impact-list"
      >
        <button
          v-for="imp in item.extraInfo.lineageCard.downstreamItems"
          :key="imp.moduleName"
          type="button"
          class="agent-impact-row agent-impact-link"
          :title="`跳转到「${imp.moduleName}」的引用位置`"
          @click="emit('jump-to-module', {
            rid: imp.moduleRid,
            name: imp.moduleName,
            section: imp.section,
            groupRid: imp.groupRid
          })"
        >
          <span class="agent-impact-mod">{{ imp.moduleName }}</span>
          <span class="agent-impact-use">{{ imp.usages.join("、") }} <RightOutlined /></span>
        </button>
      </div>
    </div>
  </div>
  <AgentMessageActions
    :item="item"
    :account-key="accountKey"
    :busy="busy"
    :chat-streaming="chatStreaming"
    :same-account="sameAccount"
    :can-confirm="canConfirm"
    :can-undo="canUndo"
    @jump-to-diff="emit('jump-to-diff', $event)"
    @confirm-linkage="emit('confirm-linkage')"
    @repair-linkage="emit('repair-linkage')"
    @cancel-linkage="emit('cancel-linkage')"
    @undo-step="emit('undo-step')"
    @reapply-step="emit('reapply-step')"
  >
    <div
      v-if="item.extraInfo?.attachments?.length"
      class="agent-msg-attachments"
    >
      <a-image-preview-group>
        <div
          v-for="att in item.extraInfo.attachments"
          :key="att.id"
          class="agent-square-card"
          :class="{ 'is-img': att.kind === 'image' && getAttachmentPreviewUrl(att.id) }"
        >
          <a-image
            v-if="att.kind === 'image' && getAttachmentPreviewUrl(att.id)"
            :src="getAttachmentPreviewUrl(att.id)"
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
                  <FileImageOutlined v-else-if="att.kind === 'image'" />
                  <FileTextOutlined v-else />
                </span>
                <span class="agent-square-doc-size">{{ formatFileSize(att.size) }}</span>
              </div>
              <div class="agent-square-doc-foot">
                <span class="agent-square-foot-name">{{ att.name }}</span>
              </div>
            </div>
          </a-tooltip>
        </div>
      </a-image-preview-group>
    </div>
    <AgentMarkdown
      v-if="item.content && item.role === 'assistant'"
      :content="item.content"
      :streaming="Boolean(item.extraInfo?.streaming)"
    />
    <template v-else-if="item.content">{{ item.content }}</template>
    <span
      v-else-if="item.extraInfo?.streaming && !item.extraInfo?.thinking"
      class="agent-streaming-hint"
    >
      正在思考与生成…
    </span>
    <div
      v-if="item.extraInfo?.needsModelConfig"
      class="agent-inline-actions"
    >
      <a-button
        size="small"
        type="primary"
        @click="emit('open-config')"
      >
        <SettingOutlined /> 打开 AI 模型配置
      </a-button>
    </div>
    <div
      v-if="item.extraInfo?.choices?.length"
      class="agent-choice-list"
    >
      <button
        v-for="ch in item.extraInfo.choices"
        :key="ch.id"
        type="button"
        class="agent-choice-btn"
        :class="{ 'is-selected': ch.selected }"
        :disabled="busy || item.extraInfo?.choiceResolved || !sameAccount"
        @click="emit('apply-choice', ch)"
      >
        <span class="agent-choice-title">{{ ch.label }}</span>
        <span v-if="ch.description" class="agent-choice-desc">{{
          ch.description
        }}</span>
      </button>
    </div>
  </AgentMessageActions>
  <div
    v-if="item.role === 'assistant' && item.extraInfo?.usage?.costEstimate"
    class="agent-cost-box"
  >
    <button
      type="button"
      class="agent-cost-toggle"
      @click="emit('toggle-cost')"
    >
      <RightOutlined
        class="agent-chevron"
        :class="{ 'is-open': item.extraInfo.costExpanded }"
      />
      <span>
        本轮费用 ≈ {{ formatCostAmount(item.extraInfo.usage.costEstimate.totalCost, item.extraInfo.usage.costEstimate.currency) }}
      </span>
    </button>
    <div
      v-if="item.extraInfo.costExpanded"
      class="agent-cost-panel"
    >
      <div class="agent-cost-note">
        按已记录用量和{{ item.extraInfo.usage.costEstimate.pricingLabel }}估算（仅供参考）；单价单位为每百万 Token。
      </div>
      <div class="agent-cost-lines">
        <div
          v-for="(line, lIdx) in item.extraInfo.usage.costEstimate.lines"
          :key="`${line.model}-${line.kind}-${lIdx}`"
          class="agent-cost-line"
        >
          {{ line.model }} · {{ costKindLabel(line.kind) }}：{{ line.tokens.toLocaleString() }} × {{ formatUnitPrice(line.pricePerMillion, item.extraInfo.usage.costEstimate.currency) }} / 1,000,000 ≈ {{ formatCostAmount(line.cost, item.extraInfo.usage.costEstimate.currency) }}
        </div>
      </div>
      <div class="agent-calls-wrap">
        <button
          type="button"
          class="agent-calls-toggle"
          @click="emit('toggle-calls')"
        >
          <RightOutlined
            class="agent-chevron"
            :class="{ 'is-open': item.extraInfo.callsExpanded }"
          />
          <span>逐次调用明细 ({{ item.extraInfo.usage.calls.length }})</span>
        </button>
        <div
          v-if="item.extraInfo.callsExpanded"
          class="agent-calls-list"
        >
          <div
            v-for="(call, cIdx) in item.extraInfo.usage.calls"
            :key="cIdx"
            class="agent-call-row"
          >
            <span>#{{ cIdx + 1 }} {{ call.provider }} / {{ call.model }}</span>
            <span>
              输入 {{ call.uncachedInputTokens.toLocaleString() }} · 缓存 {{ call.cacheReadTokens.toLocaleString() }} · 输出 {{ call.outputTokens.toLocaleString() }} tok
              <template v-if="call.durationMs"> · {{ Math.max(1, Math.round(call.durationMs / 1000)) }}s</template>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style src="./AgentMessageContent.less" scoped lang="less"></style>
