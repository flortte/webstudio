<script setup lang="ts">
import type { CSSProperties } from "vue";
import { fieldTypes, type AgentManifest, type ManifestField } from "@/utils/agent-manifest";

defineProps<{ manifest: AgentManifest; busy: boolean; applied: boolean; error: string; themeStyle: CSSProperties }>();
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{
  "rename-catalog": [name: string];
  "set-required": [field: ManifestField, required: boolean];
  apply: [];
}>();
</script>

<template>
  <a-modal
    v-model:open="open"
    :title="manifest.title"
    :width="760"
    :footer="null"
    :style="themeStyle"
    :body-style="{ maxHeight: '65vh', overflowY: 'auto' }"
    :mask-closable="!busy"
    :closable="!busy"
    :keyboard="!busy"
    :destroy-on-close="true"
  >
    <a-alert v-if="error" :message="error" type="error" show-icon />
    <div class="agent-review">
      <a-alert
        v-if="applied"
        message="已应用到账套"
        type="success"
        show-icon
      />
      <details class="agent-source">
        <summary>查看需求原文</summary>
        <p>{{ manifest.requirement }}</p>
      </details>
      <label class="agent-label"
        >业务空间
        <a-input
          :value="manifest.catalog.name"
          @update:value="emit('rename-catalog', $event)"
          :disabled="busy || applied"
          aria-label="业务空间名称"
        />
      </label>
      <section
        v-for="module in manifest.catalog.modules"
        :key="module.table"
        class="agent-module"
      >
        <h3>{{ module.name }}</h3>
        <span class="agent-code">{{ module.table }}</span>
        <div
          v-for="group in module.groups"
          :key="group.name"
          class="agent-group"
        >
          <h4>
            {{ group.name }}
            <span>{{ group.isTable ? "明细子表" : "主表" }}</span>
          </h4>
          <div
            v-for="field in group.fields"
            :key="field.column"
            class="agent-field"
          >
            <div>
              <strong>{{ field.name }}</strong><code>{{ field.column }}</code>
            </div>
            <span
              >{{ fieldTypes[field.type].label
              }}{{
                field.type === "dtFloat" ? ` · ${field.scale ?? 2}位` : ""
              }}</span
            >
            <a-checkbox
              :checked="field.required"
              @update:checked="emit('set-required', field, Boolean($event))"
              :disabled="busy || applied"
              :aria-label="`${field.name}必填`"
              >必填</a-checkbox
            >
            <p v-if="field.multiply" class="agent-formula">
              {{ field.column }} = {{ field.multiply.join(" × ") }}
            </p>
          </div>
        </div>
      </section>
      <a-button
        block
        type="primary"
        :disabled="applied"
        :loading="busy"
        @click="emit('apply')"
        >{{ applied ? "已应用" : "确认应用到账套" }}</a-button
      >
    </div>
  </a-modal>
</template>

<style scoped lang="less">
.agent-label {
  display: grid;
  gap: 6px;
  font-size: 12px;
}
.agent-source {
  font-size: 12px;
  color: var(--agent-muted);
  padding: 10px 0 16px;
  summary {
    cursor: pointer;
  }
  p {
    margin: 8px 0 0;
    line-height: 1.8;
  }
}
.agent-module {
  h3 {
    margin: 20px 0 0;
    color: inherit;
  }
  h4 {
    margin: 16px 0 6px;
    color: inherit;
    font-size: 13px;
    span {
      color: var(--agent-muted);
      font-weight: normal;
      margin-left: 8px;
    }
  }
}
.agent-code {
  font-size: 12px;
  color: var(--agent-muted);
}
.agent-field {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 8px;
  align-items: center;
  padding: 9px 0;
  border-bottom: 1px solid var(--agent-border);
  font-size: 12px;
  strong {
    font-weight: 500;
  }
  code {
    display: block;
    color: var(--agent-muted);
    font-size: 11px;
  }
}
.agent-formula {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--agent-muted);
  font-family: monospace;
}
</style>
