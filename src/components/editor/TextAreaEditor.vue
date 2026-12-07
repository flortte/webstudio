<template>
  <div>
    <a-modal
      ref="editModalRef"
      :width="state.isFullscreen ? '100vw' : '45vw'"
      :title="'条件编辑器'"
      v-model:open="state.open"
      :destroy-on-close="true"
      :maskClosable="false"
      :wrap-style="{ overflow: 'hidden' }"
      :bodyStyle="state.bodyStyle"
      :style="state.overlayStyle"
      :centered="true"
      @ok="goBackSave"
      @cancel="goBackOnly"
    >
      <template #closeIcon>
        <div class="modal-close-x">
          <CustomIcon
            :name="state.isFullscreen ? 'quxiaoquanping1' : 'quanping'"
            size="16"
            :title="state.isFullscreen ? '取消全屏' : '打开全屏'"
            style="margin-right: 5px; fill: #1890ff"
            @click="openFullScreenModal($event)"
          ></CustomIcon>
          <CloseOutlined @click="goBackOnly" />
        </div>
      </template>
      <div>
        <a-textarea
          id="textarea-input"
          :style="{
            minHeight: state.isFullscreen ? '790px' : '340px'
          }"
          allowClear
          v-model:value="state.value"
          placeholder="请输入..."
        />
      </div>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  toRefs,
  onMounted,
  watchEffect,
  computed,
  watch
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { message, Modal } from "ant-design-vue";
import { CloseOutlined } from "@ant-design/icons-vue";
import { WithNil } from "@/model/basic-model";
import { AccountHelper } from "@/utils/account-helper";

defineOptions({ name: "TextAreaEditor" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const props = defineProps({
  infoValue: {
    type: String
  },
  openModal: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(["onCloseEditor"]);

const state = reactive<{
  open: boolean;
  overlayStyle: any;
  bodyStyle: any;
  isFullscreen: boolean;
  value: WithNil<string>;
}>({
  open: false,
  overlayStyle: {},
  bodyStyle: {
    minHeight: "35vh"
  },
  isFullscreen: false,
  value: null
});
onMounted(() => {
  //console.log('onMounted')
});
watch(
  () => props.openModal,
  (currentValue, prevValue) => {
    console.log("watch监听props.openModal变化", currentValue, prevValue);
    if (currentValue !== null) {
      state.open = currentValue;
    } else {
      state.open = false;
    }
    if (state.open) {
      // state.tableLoading = true;
      state.value = props.infoValue;
      setTimeout(() => {
        const dto = document.getElementById("textarea-input");
        if (dto) dto.style.resize = "none";
      }, 100);
    }
  },
  {
    immediate: true
  }
);
watchEffect(() => {});
function openFullScreenModal(e: any) {
  state.isFullscreen = !state.isFullscreen;
  state.overlayStyle = AccountHelper.fullScreen(
    e,
    state.isFullscreen,
    state.bodyStyle
  );
  if (!state.isFullscreen) {
    Object.assign(state.bodyStyle, {
      minHeight: "35vh",
      height: "initial"
    });
  }
}
function goBackOnly() {
  emits("onCloseEditor", props.infoValue, true);
}
function goBackSave() {
  emits("onCloseEditor", state.value);
}
</script>
<style scoped lang="less"></style>
