<script setup lang="ts">
import {
  AimOutlined,
  CheckOutlined,
  UndoOutlined,
  DownOutlined,
  UpOutlined
} from "@ant-design/icons-vue";
import type { ActionDiffItem } from "@/utils/agent-executor";
import {
  getStandaloneOmittedModules,
  getStepReapplyPlan,
  isLinkagePreviewApplied
} from "./agent-action-preview";
import type { ChatMessage } from "./agent-chat-types";
import { computed, reactive, watch } from "vue";

const props = defineProps<{
  item: ChatMessage;
  accountKey: string;
  busy: boolean;
  chatStreaming: boolean;
  sameAccount: boolean;
  canConfirm: boolean;
  canUndo: boolean;
}>();
const emit = defineEmits<{
  "jump-to-diff": [diff: ActionDiffItem];
  "confirm-linkage": [];
  "repair-linkage": [];
  "cancel-linkage": [];
  "undo-step": [];
  "reapply-step": [];
}>();

const LINEAGE_USAGE_LABELS: Record<string, string> = {
  Fill: "数据填充",
  CalcField: "计算公式",
  StatisticField: "汇总统计",
  Temporary: "临时字段公式",
  FootCalc: "表尾统计",
  Link: "跳转链接",
  Query: "关联查询",
  ButtonEdit: "按钮控件关联",
  ComboBox: "下拉选项引用",
  TitleField: "模块标题字段",
  Snapshot: "单据快照",
  Thumbnails: "缩略图",
  ConditionsConfig: "条件响应规则",
  DataFill: "按钮填充",
  DataLink: "按钮链接",
  DataQuery: "按钮查询",
  Dictionary: "字典关联",
  Module: "模块关联"
};
interface ImpactSelection {
  targetPath: string;
  modulePaths: string[];
}

// 展开状态：key = `${targetPath}-${idx}`
const expandedKeys = reactive<Record<string, boolean>>({});
// 勾选状态：idx -> 选中的 modulePath 列表
const selectedPaths = reactive<Record<number, string[]>>({});

/** 默认全选；已初始化过的不覆盖，保住用户的取消操作 */
function initSelection() {
  const impacts = props.item.extraInfo?.linkagePreview?.impacts ?? [];
  impacts.forEach((imp, idx) => {
    if (!(idx in selectedPaths)) {
      selectedPaths[idx] = [...(imp.impactedModulePath ?? [])];
    }
  });
}
watch(
  () => props.item.extraInfo?.linkagePreview?.impacts?.length ?? 0,
  () => initSelection(),
  { immediate: true }
);

const toggleExpand = (key: string) => {
  expandedKeys[key] = !expandedKeys[key];
};
const isPathSelected = (idx: number, path: string) =>
  (selectedPaths[idx] ?? []).includes(path);
const togglePath = (idx: number, path: string) => {
  const list = selectedPaths[idx] ?? (selectedPaths[idx] = []);
  const i = list.indexOf(path);
  i >= 0 ? list.splice(i, 1) : list.push(path);
};

const totalCount = computed(() =>
  (props.item.extraInfo?.linkagePreview?.impacts ?? []).reduce(
    (n, imp) => n + (imp.impactedModulePath?.length ?? 0),
    0
  )
);
const selectedCount = computed(() =>
  Object.values(selectedPaths).reduce((n, arr) => n + arr.length, 0)
);

const selectAllPaths = () => initAll(true);
const clearAllPaths = () => initAll(false);
function initAll(checked: boolean) {
  const impacts = props.item.extraInfo?.linkagePreview?.impacts ?? [];
  impacts.forEach((imp, idx) => {
    selectedPaths[idx] = checked ? [...(imp.impactedModulePath ?? [])] : [];
  });
}

/** 提交给执行层的结果 */
function buildSelection(): ImpactSelection[] {
  const impacts = props.item.extraInfo?.linkagePreview?.impacts ?? [];
  return impacts
    .map((imp, idx) => ({
      targetPath: imp.targetPath,
      modulePaths: [...(selectedPaths[idx] ?? [])]
    }))
    .filter(x => x.modulePaths.length > 0);
}
function formatLineageUsageLabel(kind: string): string {
  return LINEAGE_USAGE_LABELS[kind] || kind;
}
</script>

<template>
  <div
    v-if="!item.extraInfo?.verifyCard && !item.extraInfo?.lineageCard"
    class="agent-msg-body"
  >
    <slot />
    <div v-if="item.extraInfo?.linkagePreview" class="agent-linkage-card">
      <div class="agent-card-head">
        <strong>变更影响预览</strong>
        <div class="agent-card-badges">
          <a-tag v-if="isLinkagePreviewApplied(item)" color="success"
            >已应用</a-tag
          >
          <a-tag
            v-else-if="item.extraInfo.linkagePreview.rejected"
            color="default"
            >已取消</a-tag
          >
          <a-tag
            v-else-if="
              item.extraInfo.linkagePreview.blockedItems.length ||
              item.extraInfo.linkagePreview.newErrorsCount
            "
            color="error"
            >存在拦截项</a-tag
          >
          <a-tag v-else color="warning">待确认执行</a-tag>
        </div>
      </div>
      <div
        v-if="item.extraInfo.linkagePreview.blockedItems.length"
        class="agent-preview-block"
      >
        <div class="agent-preview-section-title is-danger">
          🔴 拦截项（需调整后执行）
        </div>
        <div
          v-for="(blk, idx) in item.extraInfo.linkagePreview.blockedItems"
          :key="`${blk.code}-${idx}`"
          class="agent-preview-row is-danger"
        >
          <strong>{{ blk.targetPath || blk.actionType }}</strong>
          <span>{{ blk.reason }}（建议：{{ blk.suggestion }}）</span>
        </div>
      </div>
      <div
        v-if="item.extraInfo.linkagePreview.newErrorsCount"
        class="agent-preview-block"
      >
        <div class="agent-preview-section-title is-danger">
          🔴 预计新增
          {{ item.extraInfo.linkagePreview.newErrorsCount }}
          处校验报错
        </div>
        <div
          v-for="(errTxt, idx) in item.extraInfo.linkagePreview
            .newErrorsPreview"
          :key="idx"
          class="agent-preview-row is-danger"
        >
          <span>{{ errTxt }}</span>
        </div>
      </div>
      <div
        v-if="
          item.extraInfo.linkagePreview.diffs?.length ||
          item.extraInfo.linkagePreview.executableSummaries.length
        "
        class="agent-preview-block"
      >
        <div class="agent-preview-section-title is-ok">🟢 拟执行变更</div>
        <div
          v-if="item.extraInfo.linkagePreview.diffs?.length"
          class="agent-diff-list"
        >
          <div
            v-for="(diff, idx) in item.extraInfo.linkagePreview.diffs"
            :key="`${diff.actionIndex}-${idx}`"
            class="agent-diff-item"
          >
            <div class="agent-diff-head">
              <button
                v-if="diff.moduleName || diff.dictionaryName"
                type="button"
                class="agent-diff-link"
                title="点击定位到对应对象"
                @click="emit('jump-to-diff', diff)"
              >
                <AimOutlined />
                <span>{{ diff.targetLabel }}</span>
              </button>
              <span v-else class="agent-diff-static">{{
                diff.targetLabel
              }}</span>
              <span
                v-if="item.extraInfo.linkagePreview.executableSummaries[idx]"
                class="agent-diff-summary"
              >
                {{ item.extraInfo.linkagePreview.executableSummaries[idx] }}
              </span>
            </div>
            <div v-if="diff.changes.length" class="agent-diff-changes">
              <span
                v-for="(chg, cIdx) in diff.changes"
                :key="cIdx"
                class="agent-diff-chip"
              >
                <em>{{ chg.label }}：</em>
                <template
                  v-if="chg.before !== undefined && chg.after !== undefined"
                >
                  <del>{{ chg.before }}</del>
                  <span class="agent-diff-arrow">→</span>
                  <ins>{{ chg.after }}</ins>
                </template>
                <ins v-else-if="chg.after !== undefined">{{ chg.after }}</ins>
                <del v-else-if="chg.before !== undefined">{{ chg.before }}</del>
              </span>
            </div>
          </div>
        </div>
        <ul v-else class="agent-preview-ul">
          <li
            v-for="(line, idx) in item.extraInfo.linkagePreview
              .executableSummaries"
            :key="idx"
          >
            {{ line }}
          </li>
        </ul>
      </div>
      <div
        v-if="item.extraInfo.linkagePreview.impacts.length"
        class="agent-preview-block"
      >
        <div class="agent-preview-section-title is-warn agent-impact-title">
          <span>🟡 下游引用影响</span>
          <span class="agent-impact-count"
            >已选 {{ selectedCount }}/{{ totalCount }}</span
          >
          <a-button
            size="small"
            type="link"
            :disabled="busy"
            @click="selectAllPaths"
            >全选</a-button
          >
          <a-button
            size="small"
            type="link"
            :disabled="busy"
            @click="clearAllPaths"
            >全不选</a-button
          >
        </div>
        <div class="agent-impact-list">
          <div
            v-for="(imp, idx) in item.extraInfo.linkagePreview.impacts"
            :key="`${imp.targetPath}-${idx}`"
            class="agent-impact-row"
          >
            <div class="agent-impact-head">
              <span class="agent-impact-mod">{{
                imp.impactedModules.join("、")
              }}</span>
              <span class="agent-impact-use">
                {{ imp.targetPath }}：{{
                  imp.usages.map(formatLineageUsageLabel).join("、")
                }}
              </span>
              <a-button
                size="small"
                type="link"
                :disabled="busy"
                @click="toggleExpand(`${imp.targetPath}-${idx}`)"
              >
                <UpOutlined v-if="expandedKeys[`${imp.targetPath}-${idx}`]" />
                <DownOutlined v-else />
                {{ expandedKeys[`${imp.targetPath}-${idx}`] ? "收起" : "展开" }}
              </a-button>
            </div>
            <div
              v-if="expandedKeys[`${imp.targetPath}-${idx}`]"
              class="agent-impact-paths"
            >
              <a-checkbox
                v-for="path in imp.impactedModulePath"
                :key="path"
                :checked="isPathSelected(idx, path)"
                :disabled="busy || !canConfirm"
                @change="togglePath(idx, path)"
              >
                {{ path }}
              </a-checkbox>
              <div
                v-if="!(imp.impactedModulePath || []).length"
                class="agent-impact-empty"
              >
                无可同步模块
              </div>
            </div>
          </div>
        </div>
      </div>
      <div
        v-if="getStandaloneOmittedModules(item.extraInfo.linkagePreview).length"
        class="agent-preview-block"
      >
        <div class="agent-preview-section-title is-warn">
          🟡 未联动修改模块：{{
            getStandaloneOmittedModules(item.extraInfo.linkagePreview).join(
              "、"
            )
          }}
        </div>
      </div>
      <div
        v-if="
          !isLinkagePreviewApplied(item) &&
          !item.extraInfo.linkagePreview.rejected
        "
        class="agent-card-actions"
      >
        <a-button
          type="primary"
          size="small"
          :disabled="busy || chatStreaming || !canConfirm"
          @click="emit('confirm-linkage')"
        >
          {{ item.extraInfo.stepReceipt?.undone ? "重新应用" : "确认执行" }}
        </a-button>
        <a-button
          v-if="
            item.extraInfo.linkagePreview.blockedItems.length ||
            item.extraInfo.linkagePreview.newErrorsCount
          "
          size="small"
          :disabled="busy || !sameAccount"
          @click="emit('repair-linkage')"
        >
          让 AI 修正方案
        </a-button>
        <a-button
          size="small"
          :disabled="busy || chatStreaming"
          @click="emit('cancel-linkage')"
        >
          取消
        </a-button>
      </div>
    </div>
  </div>
  <div v-if="item.extraInfo?.stepReceipt" class="agent-step-receipt">
    <div class="agent-step-receipt-head">
      <span class="agent-step-receipt-title">
        <CheckOutlined v-if="!item.extraInfo.stepReceipt.undone" />
        {{
          item.extraInfo.stepReceipt.undone
            ? "已撤销此步修改"
            : "已执行并写入账套"
        }}
      </span>
      <span class="agent-step-verify">
        {{
          item.extraInfo.stepReceipt.newErrorsCount > 0
            ? `新增 ${item.extraInfo.stepReceipt.newErrorsCount} 报错`
            : "校验零新增报错"
        }}
      </span>
    </div>
    <div
      v-if="item.extraInfo.stepReceipt.diffs?.length"
      class="agent-diff-list is-receipt"
    >
      <div
        v-for="(diff, idx) in item.extraInfo.stepReceipt.diffs"
        :key="`${diff.actionIndex}-${idx}`"
        class="agent-diff-item"
      >
        <div class="agent-diff-head">
          <button
            v-if="diff.moduleName || diff.dictionaryName"
            type="button"
            class="agent-diff-link"
            title="点击定位到对应对象"
            @click="emit('jump-to-diff', diff)"
          >
            <AimOutlined />
            <span>{{ diff.targetLabel }}</span>
          </button>
          <span v-else class="agent-diff-static">{{ diff.targetLabel }}</span>
          <span
            v-if="item.extraInfo.stepReceipt.summaryLines[idx]"
            class="agent-diff-summary"
          >
            {{ item.extraInfo.stepReceipt.summaryLines[idx] }}
          </span>
        </div>
        <div v-if="diff.changes.length" class="agent-diff-changes">
          <span
            v-for="(chg, cIdx) in diff.changes"
            :key="cIdx"
            class="agent-diff-chip"
          >
            <em>{{ chg.label }}：</em>
            <template
              v-if="chg.before !== undefined && chg.after !== undefined"
            >
              <del>{{ chg.before }}</del>
              <span class="agent-diff-arrow">→</span>
              <ins>{{ chg.after }}</ins>
            </template>
            <ins v-else-if="chg.after !== undefined">{{ chg.after }}</ins>
            <del v-else-if="chg.before !== undefined">{{ chg.before }}</del>
          </span>
        </div>
      </div>
    </div>
    <ul
      v-else-if="item.extraInfo.stepReceipt.summaryLines.length"
      class="agent-step-list"
    >
      <li
        v-for="(line, idx) in item.extraInfo.stepReceipt.summaryLines"
        :key="idx"
      >
        {{ line }}
      </li>
    </ul>
    <div v-if="canUndo" class="agent-step-actions">
      <a-button
        size="small"
        type="link"
        :disabled="busy"
        @click="emit('undo-step')"
      >
        <UndoOutlined /> 撤销此步
      </a-button>
    </div>
    <div
      v-else-if="getStepReapplyPlan(item, accountKey)"
      class="agent-step-actions"
    >
      <a-button
        size="small"
        type="link"
        :disabled="busy || chatStreaming"
        @click="emit('reapply-step')"
      >
        重新应用
      </a-button>
    </div>
  </div>
</template>

<style scoped lang="less">
@import "./agent-message-cards.less";

.agent-msg-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.agent-linkage-card,
.agent-step-receipt {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  margin-top: 8px;
  padding: 10px 12px;
  border-radius: 6px;
  border: 1px solid var(--agent-border);
  background: var(--agent-bg);
  font-size: 12px;
}
.agent-linkage-card {
  .agent-impact-row {
    flex-direction: column;
    align-items: stretch;
    gap: 3px;
  }
  .agent-impact-mod {
    flex: none;
    max-width: 100%;
  }
  .agent-impact-use {
    flex: none;
    text-align: left;
  }
}
.agent-preview-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.agent-preview-section-title {
  font-weight: 600;
  font-size: 12px;
  overflow-wrap: anywhere;
  word-break: break-word;
  &.is-danger {
    color: #ff4d4f;
  }
  &.is-warn {
    color: #d48806;
  }
  &.is-ok {
    color: #389e0d;
  }
}
.agent-preview-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 77, 79, 0.3);
  background: rgba(255, 77, 79, 0.05);
}
.agent-preview-ul,
.agent-step-list {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: 1.5;
}
.agent-step-receipt-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.agent-step-receipt-title {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 600;
}
.agent-step-verify {
  color: var(--agent-muted);
  font-size: 11px;
}
.agent-step-actions {
  display: flex;
  justify-content: flex-end;
  :deep(.ant-btn) {
    height: auto;
    padding: 0 2px;
    font-size: 12px;
  }
}

.agent-diff-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  &.is-receipt {
    margin-top: 2px;
  }
}
.agent-diff-item {
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid var(--agent-border);
  background: var(--agent-bg);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.agent-diff-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 12px;
}
.agent-diff-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  border-radius: 4px;
  border: 1px solid rgba(22, 119, 255, 0.25);
  background: rgba(22, 119, 255, 0.06);
  color: #1677ff;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  &:hover {
    background: rgba(22, 119, 255, 0.14);
    border-color: rgba(22, 119, 255, 0.45);
  }
}
.agent-diff-static {
  font-weight: 500;
  font-size: 12px;
}
.agent-diff-summary {
  color: var(--agent-muted);
  font-size: 11.5px;
}
.agent-diff-changes {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.agent-diff-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(127, 127, 127, 0.08);
  font-size: 11px;
  em {
    font-style: normal;
    color: var(--agent-muted);
  }
  del {
    color: #cf1322;
    text-decoration: line-through;
    opacity: 0.85;
  }
  ins {
    color: #389e0d;
    text-decoration: none;
    font-weight: 500;
  }
}
.agent-diff-arrow {
  color: var(--agent-muted);
  margin: 0 1px;
}
.agent-impact-title {
  display: flex;
  align-items: center;
  gap: 8px;
}
.agent-impact-count {
  font-weight: 400;
  color: var(--agent-muted);
}
.agent-impact-head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.agent-impact-paths {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 4px;
  padding-left: 4px;
  :deep(.ant-checkbox-wrapper) {
    font-size: 12px;
  }
}
.agent-impact-empty {
  color: var(--agent-muted);
  font-size: 11.5px;
}
</style>
