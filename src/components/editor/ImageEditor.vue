<template>
  <div>
    <a-modal
      ref="editModalRef"
      width="50vw"
      title="图片预览编辑器"
      v-model:open="state.open"
      :destroy-on-close="true"
      :maskClosable="false"
      :wrap-style="{ overflow: 'hidden' }"
      @ok="goBackSave"
      @cancel="goBackOnly"
    >
      <a-form
        ref="formRef"
        name="advanced"
        class="ant-advanced-search-form"
        :model="state.advancedInfo"
        layout="vertical"
      >
        <a-form-item name="type" label="类别">
          <a-radio-group
            v-model:value="state.selectType"
            :options="types"
            @change="onRadioChange"
          />
        </a-form-item>
        <template v-if="state.selectType !== 'None'">
          <a-form-item name="field_name" label="字段">
            <a-input-group compact style="display: flex">
              <a-input
                v-model:value="state.advancedInfo.snapshot.field_name"
                allow-clear
              />
              <a-tooltip title="快速选择">
                <a-button @click="openImageSelectModal('photo_field')">
                  <template #icon><EllipsisOutlined /></template>
                </a-button>
              </a-tooltip>
            </a-input-group>
          </a-form-item>
        </template>
        <InsertArgument
          v-if="state.selectType !== 'None'"
          :type="'dynamic'"
          :textareaRef="'conditionsRef'"
          :insertFieldsVisible="state.selectType === 'Expression'"
          :value="
            state.advancedInfo.snapshot[
              state.selectType === 'Expression' ? 'conditions' : 'sql'
            ]
          "
          :specifyModules="state.specifyModules"
          @onValueChange="onValueChange"
          @onInsertValueChange="onInsertValueChange($event, 'dynamic')"
        >
        </InsertArgument>
      </a-form>
    </a-modal>
    <FieldTree
      :isShowModal="state.isShowModal"
      :type="state.curFieldType"
      :allowDataType="state.allowDataType"
      :rootNodeType="state.rootNodeType"
      :specifyModules="state.specifyModules"
      :params="state.curFieldTreeNode"
      :specifyConcatCurrent="false"
      @onSave="onSaveField"
      @onCloseModal="state.isShowModal = false"
    ></FieldTree>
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
import { LeftOutlined, EllipsisOutlined } from "@ant-design/icons-vue";
import {
  AdvancedPropertiesDto,
  ImageInfoDto,
  ImageTextInfoDto
} from "@/model/properties-model";
import { EditorAtConditionOptions } from "@/model/const/form";
import { AccountHelper } from "@/utils/account-helper";
import { ImageEditorType } from "#/form";
import {
  AccountDto,
  BaseInfoDto,
  FieldInfoDto,
  FieldTreeSelectDto,
  GroupInfoDto,
  TreeNodeDto
} from "@/model/account-model";
import { WithNil } from "@/model/basic-model";
import { cloneDeep } from "lodash-es";
import { ModuleInfoDto } from "@/model/account-model";
import { RootTreeNodeType } from "@/model/const/tree";

defineOptions({ name: "ImageEditor" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  openModal: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(["onCloseEditor"]);
const conditionsRef = ref();
const state = reactive<{
  open: boolean;
  projectInfo: WithNil<AccountDto>;
  advancedInfo: AdvancedPropertiesDto;
  selectType: ImageEditorType;
  isShowModal: boolean;
  curFieldType: string;
  specifyModules: string[];
  allowDataType: WithNil<string[]>;
  rootNodeType: RootTreeNodeType[];
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
}>({
  open: false,
  projectInfo: null,
  advancedInfo: AdvancedPropertiesDto.create(),
  selectType: "None",
  isShowModal: false,
  curFieldType: "",
  specifyModules: [],
  allowDataType: null,
  rootNodeType: ["dictionaries", "space", "system"],
  curFieldTreeNode: null
});
const types = [
  {
    label: "无",
    value: "None"
  },
  {
    label: "表达式",
    value: "Expression"
  },
  {
    label: "SQL",
    value: "SQL"
  }
];
onMounted(() => {
  // initEditor();
});
watch(
  () => props.openModal,
  (currentValue, prevValue) => {
    console.log("watch监听props.openModal变化", currentValue, prevValue);
    if (currentValue !== null) {
      state.open = currentValue;
    }
    if (state.open) {
      initEditor();
    }
  },
  {
    immediate: true
  }
);
watchEffect(() => {
  // state.projectInfo = cloneDeep(store.accountList[store.accountIndex]);
});
function initEditor() {
  state.advancedInfo = cloneDeep(
    toRefs(props).info.value?.advanced
  ) as AdvancedPropertiesDto;
  const dto = ImageTextInfoDto.create();
  AccountHelper.handleDefectField(state.advancedInfo.snapshot, dto);
  state.selectType = state.advancedInfo.snapshot_class_name;
  state.specifyModules = state.advancedInfo.snapshot.field_name
    ? [state.advancedInfo.snapshot.field_name]
    : [];
  console.log("图片预览监听值触发", props.info, state.advancedInfo);
}
function onRadioChange(e: Event) {
  state.advancedInfo.snapshot_class_name = state.selectType;
}
function openImageSelectModal(type: string) {
  if (type === "photo_field") {
    state.allowDataType = ["dtImage"];
  } else {
    state.allowDataType = null;
  }
  state.isShowModal = true;
  state.curFieldType = type;
}
function onValueChange(e: any) {
  state.advancedInfo.thumbnails[
    state.selectType === "Expression" ? "conditions" : "sql"
  ] = e;
}
function onInsertValueChange(value: string, field: string) {
  console.log("获取插入值", value);
  if (field === "dynamic") {
    state.advancedInfo.snapshot[
      state.selectType === "Expression" ? "conditions" : "sql"
    ] = value;
  }
}
function onSaveField(params: FieldTreeSelectDto) {
  console.log("接收选中项", params);
  state.curFieldTreeNode = params;
  switch (state.curFieldType) {
    case "photo_field":
      state.advancedInfo.snapshot["field_name"] =
        AccountHelper.createSplitFieldByPoint(params, true);
      state.specifyModules = [state.advancedInfo.snapshot.field_name];
      break;
    default:
      (state.advancedInfo.snapshot as any)[state.curFieldType] +=
        AccountHelper.createSplitFieldByPoint(params);
      break;
  }
}
function goBackOnly() {
  emits("onCloseEditor", props.info?.advanced, true);
}
function goBackSave() {
  if (state.selectType !== "None") {
    if (state.advancedInfo.snapshot.field_name === "") {
      message.error(`字段不能为空！`);
      return;
    }
    if (state.selectType === "Expression") {
      state.advancedInfo.snapshot.sql = "";
    } else {
      state.advancedInfo.snapshot.conditions = "";
    }
  } else {
    state.advancedInfo.snapshot = {} as ImageInfoDto;
  }
  emits("onCloseEditor", state.advancedInfo);
}
</script>
<style scoped lang="less">
.v-enter-active,
.v-leave-active {
  transition: 0.3s ease-in;
}

.v-enter-from,
.v-leave-to {
  transform: translateX(330px);
  opacity: 0;
}
:deep(.ant-btn) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
}
:deep(.ant-form-item) {
  margin-bottom: 16px;
}
</style>
