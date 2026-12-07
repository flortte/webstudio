<!-- 模型设置弹窗，负责直连与平台模式的配置编辑、连接测试和保存交互。 -->
<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { message } from "ant-design-vue";
import { QuestionCircleOutlined } from "@ant-design/icons-vue";
import {
  DEFAULT_ARK_BASE_URL,
  isMaskedApiKey,
  loadAgentModelConfig,
  loadBackendModelConfig,
  matchPresetModelPricing,
  saveAgentModelConfig,
  saveBackendModelConfig,
  testAgentModelConnection,
  type AgentModelConfig,
  type AgentModelPricing,
  type AgentTransportMode
} from "@/utils/agent-model-config";

const props = defineProps<{
  userName?: string;
}>();

const emit = defineEmits<{
  saved: [config: AgentModelConfig];
}>();

const open = defineModel<boolean>("open", { default: false });

const form = reactive<AgentModelConfig>({
  useCustomModel: false,
  modelName: "",
  baseUrl: DEFAULT_ARK_BASE_URL,
  apiKey: "",
  transportMode: "direct",
  showCostEstimate: true,
  pricing: {}
});

const pricingForm = reactive<AgentModelPricing>({
  currency: "CNY",
  inputPerMillion: undefined,
  outputPerMillion: undefined,
  cacheReadPerMillion: undefined,
  cacheWritePerMillion: undefined
});
const PRICING_FIELDS: Array<{
  key: "inputPerMillion" | "outputPerMillion" | "cacheReadPerMillion" | "cacheWritePerMillion";
  label: string;
  step: number;
}> = [
  { key: "inputPerMillion", label: "输入", step: 0.1 },
  { key: "outputPerMillion", label: "输出", step: 0.1 },
  { key: "cacheReadPerMillion", label: "缓存读", step: 0.05 },
  { key: "cacheWritePerMillion", label: "缓存写", step: 0.05 }
];
const matchedPresetPricing = computed(() =>
  matchPresetModelPricing(form.modelName, form.baseUrl)
);

function applyPresetPricing() {
  pricingForm.currency = "CNY";
  const preset = matchedPresetPricing.value;
  if (preset) {
    pricingForm.inputPerMillion = preset.inputPerMillion;
    pricingForm.outputPerMillion = preset.outputPerMillion;
    pricingForm.cacheReadPerMillion = preset.cacheReadPerMillion;
    pricingForm.cacheWritePerMillion = preset.cacheWritePerMillion;
    return;
  }
  // 火山方舟常见推理接入点参考：0.8 / 8 / 0.16
  pricingForm.inputPerMillion = 0.8;
  pricingForm.outputPerMillion = 8;
  pricingForm.cacheReadPerMillion = 0.16;
  pricingForm.cacheWritePerMillion = 0;
}

const testing = ref(false);
const saving = ref(false);
const loading = ref(false);
const loadError = ref("");
const transportMode = ref<AgentTransportMode>("direct");
const backend = computed(() => transportMode.value === "backend");
const editingDisabled = computed(() => loading.value || saving.value || Boolean(loadError.value));
const hasMaskedKey = computed(() => isMaskedApiKey(form.apiKey));
let savedBackendKey = "";
let backendBaseUrl = "";

function hydrateForm(loaded: AgentModelConfig) {
  Object.assign(form, loaded, { transportMode: transportMode.value });
  form.showCostEstimate = loaded.showCostEstimate !== false;
  pricingForm.currency = loaded.pricing?.currency === "USD" ? "USD" : "CNY";
  pricingForm.inputPerMillion = loaded.pricing?.inputPerMillion;
  pricingForm.outputPerMillion = loaded.pricing?.outputPerMillion;
  pricingForm.cacheReadPerMillion = loaded.pricing?.cacheReadPerMillion;
  pricingForm.cacheWritePerMillion = loaded.pricing?.cacheWritePerMillion;
}

watch(
  [open, () => props.userName],
  ([isOpen]) => {
    if (isOpen) transportMode.value = loadAgentModelConfig(props.userName).transportMode;
  },
  { immediate: true }
);

watch([open, transportMode, () => props.userName], async ([isOpen, mode, userName], _, onCleanup) => {
  loadError.value = "";
  savedBackendKey = backendBaseUrl = "";
  loading.value = false;
  if (!isOpen) return;
  const local = loadAgentModelConfig(userName);
  if (mode === "direct") {
    hydrateForm(local);
    return;
  }
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  hydrateForm({ ...local, useCustomModel: false, modelName: "", baseUrl: DEFAULT_ARK_BASE_URL, apiKey: "" });
  loading.value = true;
  try {
    const remote = await loadBackendModelConfig(controller.signal);
    if (controller.signal.aborted) return;
    savedBackendKey = remote.apiKey;
    backendBaseUrl = remote.baseUrl;
    hydrateForm({ ...local, ...remote });
  } catch (error) {
    if (!controller.signal.aborted) loadError.value = error instanceof Error ? error.message : "读取平台配置失败";
  } finally {
    if (!controller.signal.aborted) loading.value = false;
  }
}, { immediate: true });

function validateModel() {
  if (!form.useCustomModel) return true;
  if (!form.modelName.trim() || !form.baseUrl.trim()) {
    message.warning("请填写模型名称和服务地址");
    return false;
  }
  const newKey = form.apiKey.trim() && !hasMaskedKey.value;
  if (!newKey && (!backend.value || !savedBackendKey || form.baseUrl.trim().replace(/\/+$/, "") !== backendBaseUrl.replace(/\/+$/, ""))) {
    message.warning("请填写当前服务地址的完整接口密钥");
    return false;
  }
  return true;
}

async function handleTestConnection() {
  if (testing.value || editingDisabled.value || !validateModel()) return;
  testing.value = true;
  try {
    const res = await testAgentModelConnection(form);
    if (res.ok) {
      message.success(res.message);
    } else {
      message.error(res.message);
    }
  } catch (error) {
    message.error(error instanceof Error ? error.message : "测试连接失败");
  } finally {
    testing.value = false;
  }
}

async function handleSave() {
  if (editingDisabled.value || testing.value || !validateModel()) return;
  const userName = props.userName;
  const mode = transportMode.value;
  const config = { ...form, transportMode: mode, pricing: { ...pricingForm } };
  saving.value = true;
  try {
    const saved = mode === "backend"
      ? await saveBackendModelConfig(config)
      : config;
    if (userName !== props.userName || !open.value) return;
    saveAgentModelConfig(mode === "backend"
      ? { ...loadAgentModelConfig(userName), transportMode: mode }
      : config, userName);
    emit("saved", saved);
    open.value = false;
    message.success("AI 模型配置已保存");
  } catch (error) {
    message.error(error instanceof Error ? error.message : "保存配置失败");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <a-modal
    v-model:open="open"
    title="AI 模型服务配置"
    :width="600"
    :destroy-on-close="true"
    :mask-closable="!saving"
    :closable="!saving"
    :keyboard="!saving"
    @cancel="open = false"
  >
    <a-radio-group v-model:value="transportMode" :disabled="saving || testing" option-type="button" button-style="solid">
      <a-radio-button value="direct">直连服务</a-radio-button>
      <a-radio-button value="backend">平台服务</a-radio-button>
    </a-radio-group>
    <a-alert v-if="loadError" :message="loadError" type="error" show-icon />
    <a-form
      layout="horizontal"
      :label-col="{ span: 5 }"
      :wrapper-col="{ span: 18 }"
      class="agent-config-form"
      autocomplete="off"
      :disabled="editingDisabled || testing"
    >
      <a-form-item>
        <template #label>
          <span class="agent-config-label">
            自定义模型
            <a-tooltip
              title="开启后将使用下方填写的模型与接口配置并按对应密钥计费"
            >
              <QuestionCircleOutlined class="agent-config-tip-icon" />
            </a-tooltip>
          </span>
        </template>
        <a-switch v-model:checked="form.useCustomModel" />
      </a-form-item>

      <a-form-item>
        <template #label>
          <span class="agent-config-label">
            模型名称
            <a-tooltip
              title="填写服务商提供的模型 ID 或接入点 ID，如 deepseek-chat、gpt-4o、ep-xxx"
            >
              <QuestionCircleOutlined class="agent-config-tip-icon" />
            </a-tooltip>
          </span>
        </template>
        <a-input
          v-model:value="form.modelName"
          :disabled="!form.useCustomModel"
          placeholder="请输入模型 ID 或接入点 ID"
          allow-clear
        />
      </a-form-item>

      <a-form-item>
        <template #label>
          <span class="agent-config-label">
            服务地址
            <a-tooltip
              title="填写接口根地址 Base URL（不含 /chat/completions），如 https://ark.cn-beijing.volces.com/api/v3"
            >
              <QuestionCircleOutlined class="agent-config-tip-icon" />
            </a-tooltip>
          </span>
        </template>
        <a-input
          v-model:value="form.baseUrl"
          :disabled="!form.useCustomModel"
          placeholder="请输入接口根地址（Base URL）"
          allow-clear
        />
      </a-form-item>

      <a-form-item>
        <template #label>
          <span class="agent-config-label">
            接口密钥
            <a-tooltip
              title="填写服务商提供的 API Key，密钥仅绑定当前登录账号保存"
            >
              <QuestionCircleOutlined class="agent-config-tip-icon" />
            </a-tooltip>
          </span>
        </template>
        <a-input
          v-if="hasMaskedKey"
          v-model:value="form.apiKey"
          :disabled="!form.useCustomModel"
          placeholder="请输入接口密钥（API Key）"
          allow-clear
        />
        <a-input-password
          v-else
          v-model:value="form.apiKey"
          :disabled="!form.useCustomModel"
          placeholder="请输入接口密钥（API Key）"
          autocomplete="new-password"
        />
        <div v-if="hasMaskedKey" class="agent-config-subhint">
          已保存密钥（清空后可重填）
        </div>
      </a-form-item>

      <template v-if="form.useCustomModel && !backend">
        <a-form-item>
          <template #label>
            <span class="agent-config-label">
              费用统计
              <a-tooltip
                title="开启后按下方自定义单价估算每轮费用（未填时直连暂按内置参考表估算）；关闭则仅显示 Token 使用量"
              >
                <QuestionCircleOutlined class="agent-config-tip-icon" />
              </a-tooltip>
            </span>
          </template>
          <a-switch v-model:checked="form.showCostEstimate" />
        </a-form-item>

        <a-form-item v-if="form.showCostEstimate">
          <template #label>
            <span class="agent-config-label">
              计费单价
              <a-tooltip
                title="支持切换人民币（元/百万tokens）或美元（$/1M tokens），仅用于前端估算展示；未填时直连暂按人民币内置参考表估算"
              >
                <QuestionCircleOutlined class="agent-config-tip-icon" />
              </a-tooltip>
            </span>
          </template>
          <div class="agent-pricing-grid">
            <a-input-number
              v-for="item in PRICING_FIELDS"
              :key="item.key"
              v-model:value="pricingForm[item.key]"
              :min="0"
              :step="item.step"
              :controls="false"
              placeholder="选填"
              size="small"
            >
              <template #addonBefore>{{ item.label }}</template>
              <template #addonAfter>{{
                pricingForm.currency === "USD" ? "$/1M tokens" : "元/百万tokens"
              }}</template>
            </a-input-number>
          </div>
          <div class="agent-pricing-actions">
            <a-radio-group
              v-model:value="pricingForm.currency"
              size="small"
              option-type="button"
              button-style="solid"
            >
              <a-radio-button value="CNY">人民币 ¥</a-radio-button>
              <a-radio-button value="USD">美元 $</a-radio-button>
            </a-radio-group>
            <a-button type="link" size="small" @click="applyPresetPricing">
              {{ matchedPresetPricing ? "填入匹配单价" : "填入 Seed 参考单价" }}
            </a-button>
          </div>
        </a-form-item>
      </template>
    </a-form>

    <template #footer>
      <div class="agent-config-footer">
        <a-button
          v-if="form.useCustomModel || backend"
          :loading="testing"
          :disabled="editingDisabled"
          @click="handleTestConnection"
        >
          测试连接
        </a-button>
        <span v-else />
        <div class="agent-config-footer-actions">
          <a-button :disabled="saving" @click="open = false">取消</a-button>
          <a-button type="primary" :loading="saving" :disabled="loading || !!loadError || testing" @click="handleSave">保存配置</a-button>
        </div>
      </div>
    </template>
  </a-modal>
</template>

<style scoped lang="less">
.agent-config-form {
  margin-top: 16px;
}
.agent-config-subhint {
  margin-top: 4px;
  font-size: 11px;
  opacity: 0.7;
  line-height: 1.4;
}
.agent-config-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.agent-config-tip-icon {
  opacity: 0.55;
  cursor: help;
}
.agent-config-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.agent-config-footer-actions {
  display: flex;
  gap: 8px;
}
.agent-pricing-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  :deep(.ant-input-number-group-wrapper) {
    width: 100%;
  }
  :deep(.ant-input-number-group-addon) {
    padding: 0 6px;
    font-size: 11px;
  }
}
.agent-pricing-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 6px;
  :deep(.ant-btn-link) {
    padding: 0;
    height: auto;
    font-size: 12px;
  }
}
</style>
