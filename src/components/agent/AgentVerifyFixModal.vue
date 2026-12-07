<script setup lang="ts">
import type { CSSProperties } from "vue";
import type { VerifyFixPreviewItem, VerifyFixPreviewPlan, VerifyFixStrategy } from "@/utils/agent-lineage";

defineProps<{
  fixPreview: VerifyFixPreviewPlan;
  accountName?: string;
  fixStale: boolean;
  fixCrossAccount: boolean;
  busy: boolean;
  filteredFixItems: VerifyFixPreviewItem[];
  selectedFixCount: number;
  themeStyle: CSSProperties;
}>();
const open = defineModel<boolean>("open", { required: true });
const fixFilter = defineModel<"all" | VerifyFixStrategy>("filter", { required: true });
const emit = defineEmits<{
  "set-checked": [id: string, checked: boolean];
  "rerun-verify": [];
  "open-check": [];
  regenerate: [];
  confirm: [];
}>();
</script>

<template>
  <a-modal
    v-model:open="open"
    :title="`${fixPreview.accountName} · 修复方案`"
    :width="720"
    :footer="null"
    :style="themeStyle"
    :body-style="{ maxHeight: '70vh', overflowY: 'auto' }"
    :destroy-on-close="true"
  >
    <div class="agent-fix-preview">
      <a-alert
        v-if="fixCrossAccount"
        type="warning"
        show-icon
        :message="`该方案属于「${fixPreview.accountName}」，当前打开账套为「${accountName || '其他账套'}」，仅支持查看`"
      />
      <a-alert
        v-else-if="fixPreview.applied"
        type="success"
        show-icon
        message="已确认本次修复方案"
      />
      <a-alert
        v-else-if="fixStale"
        type="warning"
        show-icon
        message="账套内容已变更，当前校验结果可能已过期，建议重新校验"
      >
        <template #action>
          <a-button size="small" type="primary" @click="emit('rerun-verify')">
            重新校验
          </a-button>
        </template>
      </a-alert>
      <div class="agent-fix-summary">
        <div class="agent-card-badges">
          <a-tag color="error">{{ fixPreview.totalErrors }} 报错</a-tag>
          <a-tag color="warning">{{ fixPreview.totalWarnings }} 警告</a-tag>
        </div>
        <a-radio-group v-model:value="fixFilter" size="small" button-style="solid">
          <a-radio-button value="all">全部 ({{ fixPreview.items.length }})</a-radio-button>
          <a-radio-button value="direct">可直修 ({{ fixPreview.directCount }})</a-radio-button>
          <a-radio-button value="ai">AI 对比修复 ({{ fixPreview.aiCount }})</a-radio-button>
          <a-radio-button value="manual">需人工 ({{ fixPreview.manualCount }})</a-radio-button>
        </a-radio-group>
      </div>
      <div class="agent-fix-list">
        <div
          v-for="issue in filteredFixItems"
          :key="issue.id"
          class="agent-fix-item"
          :class="{ 'is-manual': issue.strategy === 'manual' }"
        >
          <div class="agent-fix-item-head">
            <a-checkbox
              v-if="issue.strategy !== 'manual'"
              :checked="issue.checked"
              @update:checked="emit('set-checked', issue.id, Boolean($event))"
              :disabled="fixPreview.applied || fixStale || fixCrossAccount"
            >
              <strong>{{ issue.path }}</strong>
            </a-checkbox>
            <strong v-else class="agent-fix-manual-title">{{ issue.path }}</strong>
            <div class="agent-card-badges">
              <a-tag :color="issue.level === 'error' ? 'error' : 'warning'">
                {{ issue.level === 'error' ? '错误' : '警告' }}
              </a-tag>
              <a-tag>{{ issue.majorLabel }} · {{ issue.typeLabel }}</a-tag>
              <a-tag
                :color="
                  issue.strategy === 'direct'
                    ? 'success'
                    : issue.strategy === 'ai'
                      ? 'processing'
                      : 'default'
                "
              >
                {{
                  issue.strategy === "direct"
                    ? "安全直修"
                    : issue.strategy === "ai"
                      ? "AI 对比确认"
                      : "需人工处理"
                }}
              </a-tag>
            </div>
          </div>
          <div class="agent-fix-item-msg">
            <span>问题：{{ issue.msg }}</span>
            <code v-if="issue.value !== '-'">值：{{ issue.value }}</code>
          </div>
          <div v-if="issue.beforeValue !== undefined && issue.afterValue !== undefined" class="agent-fix-diff">
            <span>修改前后：</span>
            <code>{{ issue.beforeValue }}</code>
            <span>➔</span>
            <code>{{ issue.afterValue }}</code>
          </div>
          <div class="agent-fix-item-plan">
            {{ issue.strategy === "manual" ? "处理建议：" : "拟处理：" }}{{ issue.suggestion }}
          </div>
        </div>
        <div v-if="!filteredFixItems.length" class="agent-history-empty">
          该分类下暂无校验问题
        </div>
      </div>
      <div class="agent-fix-footer">
        <a-button
          v-if="!fixCrossAccount"
          @click="emit('open-check'); open = false"
        >
          打开校验结果页
        </a-button>
        <span v-else />
        <div class="agent-fix-footer-right">
          <a-button v-if="!fixPreview.applied && !fixCrossAccount" @click="emit('regenerate')">
            重新生成方案
          </a-button>
          <a-button @click="open = false">关闭</a-button>
          <a-button
            v-if="!fixPreview.applied && !fixCrossAccount"
            type="primary"
            :loading="busy"
            :disabled="!selectedFixCount || fixStale"
            @click="emit('confirm')"
          >
            确认修复（{{ selectedFixCount }} 项）
          </a-button>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<style scoped lang="less">
.agent-history-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 120px;
  color: var(--agent-muted);
  font-size: 12px;
}

.agent-card-badges {
  display: flex;
  gap: 4px;
  :deep(.ant-tag) {
    margin: 0;
  }
}

.agent-fix-preview {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  overflow: hidden;
}
.agent-fix-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.agent-fix-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 44vh;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 4px;
}
.agent-fix-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 10px 12px;
  border-radius: 6px;
  border: 1px solid var(--agent-border);
  background: var(--agent-bg);
  font-size: 12px;
  &.is-manual {
    opacity: 0.85;
  }
}
.agent-fix-manual-title {
  font-size: 13px;
  font-weight: 600;
}
.agent-fix-item-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.agent-fix-item-msg {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  color: var(--agent-muted);
  code {
    max-width: 100%;
    max-height: 112px;
    overflow: auto;
    white-space: pre-wrap;
    word-break: break-word;
    overflow-wrap: anywhere;
    box-sizing: border-box;
    font-size: 11px;
    line-height: 1.5;
    padding: 3px 8px;
    border-radius: 4px;
    border: 1px solid var(--agent-border);
  }
}
.agent-fix-item-plan {
  font-size: 12px;
  line-height: 1.5;
}
.agent-fix-diff {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--agent-muted);
  code {
    padding: 1px 6px;
    border-radius: 4px;
    border: 1px solid var(--agent-border);
    font-size: 11px;
  }
}
.agent-fix-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--agent-border);
}
.agent-fix-footer-right {
  display: flex;
  gap: 8px;
}
</style>
