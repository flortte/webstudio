<template>
  <div>
    <a-modal
      ref="editModalRef"
      width="50vw"
      title="图文模式编辑器"
      v-model:open="state.open"
      :destroy-on-close="true"
      :maskClosable="false"
      :wrap-style="{ overflow: 'hidden' }"
      :bodyStyle="{
        height: '70vh',
        overflow: 'auto'
      }"
      :centered="true"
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
          <a-form-item name="photo_field" label="图片">
            <a-input-group compact style="display: flex">
              <a-input
                :class="
                  calcErrorField(
                    'photo_field',
                    state.advancedInfo.thumbnails.photo_field
                  )
                    ? 'error-input'
                    : ''
                "
                v-model:value="state.advancedInfo.thumbnails.photo_field"
                allow-clear
                @change="handleFieldNameChange"
              />
              <a-button
                :class="
                  calcErrorField(
                    'photo_field',
                    state.advancedInfo.thumbnails.photo_field
                  )
                    ? 'error-input'
                    : ''
                "
                @click="openImageSelectModal('photo_field')"
              >
                <template #icon><EllipsisOutlined /></template>
              </a-button>
            </a-input-group>
          </a-form-item>
          <a-form-item name="title" label="标题">
            <a-input-group compact style="display: flex">
              <a-input
                :class="
                  calcErrorField('title', state.advancedInfo.thumbnails.title)
                    ? 'error-input'
                    : ''
                "
                v-model:value="state.advancedInfo.thumbnails.title"
                allow-clear
              />
              <a-button
                :class="
                  calcErrorField('title', state.advancedInfo.thumbnails.title)
                    ? 'error-input'
                    : ''
                "
                @click="openImageSelectModal('title')"
              >
                <template #icon><EllipsisOutlined /></template>
              </a-button>
            </a-input-group>
          </a-form-item>
          <a-form-item name="footer" label="说明">
            <a-input-group compact style="display: flex">
              <a-input
                :class="
                  calcErrorField('footer', state.advancedInfo.thumbnails.footer)
                    ? 'error-input'
                    : ''
                "
                v-model:value="state.advancedInfo.thumbnails.footer"
                allow-clear
              />
              <a-button
                :class="
                  calcErrorField('footer', state.advancedInfo.thumbnails.footer)
                    ? 'error-input'
                    : ''
                "
                @click="openImageSelectModal('footer')"
              >
                <template #icon><EllipsisOutlined /></template>
              </a-button>
            </a-input-group>
          </a-form-item>
        </template>
        <InsertArgument
          v-if="state.selectType !== 'None'"
          :type="'dynamic'"
          :textareaRef="'conditionsRef'"
          :insertFieldsVisible="state.selectType === 'Expression'"
          :value="
            state.advancedInfo.thumbnails[
              state.selectType === 'Expression' ? 'conditions' : 'sql'
            ]
          "
          :curModule="state.curModule"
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
      :curModule="state.curModule"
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
  onUnmounted,
  onBeforeUnmount,
  watch,
  toRaw
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { message, Modal } from "ant-design-vue";
import { LeftOutlined, EllipsisOutlined } from "@ant-design/icons-vue";
import {
  AdvancedPropertiesDto,
  ImageTextInfoDto
} from "@/model/properties-model";
import { EditorAtConditionOptions } from "@/model/const/form";
import { AccountHelper } from "@/utils/account-helper";
import { ImageEditorType } from "#/form";
import {
  AccountDto,
  BaseInfoDto,
  CatalogModuleInfoDto,
  FieldInfoDto,
  FieldTreeSelectDto,
  GroupInfoDto
} from "@/model/account-model";
import { WithNil } from "@/model/basic-model";
import { isNil } from "lodash-es";
import { RootTreeNodeType } from "@/model/const/tree";
import { klona } from "klona";

defineOptions({ name: "ImageTextEditor" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  curModule: {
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
  curModule: WithNil<CatalogModuleInfoDto>;
  advancedInfo: AdvancedPropertiesDto;
  selectType: ImageEditorType;
  isShowModal: boolean;
  curFieldType: string;
  specifyModules: string[];
  allowDataType: WithNil<string[]>;
  rootNodeType: RootTreeNodeType[];
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
  errorFieldMap: Map<string, any>;
  closeByButton: boolean;
}>({
  open: false,
  projectInfo: null,
  curModule: null,
  advancedInfo: AdvancedPropertiesDto.create(),
  selectType: "None",
  isShowModal: false,
  curFieldType: "",
  specifyModules: [],
  allowDataType: null,
  rootNodeType: ["dictionaries", "space", "system"],
  curFieldTreeNode: null,
  errorFieldMap: new Map(),
  closeByButton: false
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
const projectInfo = computed(() => store.accountList[store.accountIndex]);
const calcErrorField = (str: string, data: any) => {
  const regex = /\[(.*?)\]/g;
  const results: string[] = [];
  let match;
  while ((match = regex.exec(data)) !== null) {
    results.push(match[1]);
  }
  if (state.errorFieldMap.size) {
    const dto = state.errorFieldMap.get(str);
    if (dto) {
      return results.find(d => d === dto);
    } else {
      return false;
    }
  } else {
    return false;
  }
};
onMounted(() => {});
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
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  state.curModule = klona(props.curModule) as any;
});
function initEditor() {
  state.advancedInfo = klona(
    toRefs(props).info.value?.advanced
  ) as AdvancedPropertiesDto;
  const dto = ImageTextInfoDto.create();
  AccountHelper.handleDefectField(state.advancedInfo.thumbnails, dto);
  state.selectType = state.advancedInfo.thumbnails_class_name;
  state.specifyModules = state.advancedInfo.thumbnails.photo_field
    ? [state.advancedInfo.thumbnails.photo_field]
    : [];
  console.log("图文编辑器监听值触发", state.advancedInfo);
}
function onRadioChange(e: Event) {
  state.advancedInfo.thumbnails_class_name = state.selectType;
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
function handleFieldNameChange(e: any) {
  if (isNil(e.target.value) || e.target.value === "") {
    state.specifyModules = [];
  }
}
function onValueChange(e: any) {
  state.advancedInfo.thumbnails[
    state.selectType === "Expression" ? "conditions" : "sql"
  ] = e;
}
function onInsertValueChange(value: string, field: string) {
  console.log("获取插入值", value);
  if (field === "dynamic") {
    state.advancedInfo.thumbnails[
      state.selectType === "Expression" ? "conditions" : "sql"
    ] = value;
  }
}
function onSaveField(params: FieldTreeSelectDto) {
  console.log("接收选中项", params);
  state.curFieldTreeNode = params;
  switch (state.curFieldType) {
    case "photo_field":
      state.advancedInfo.thumbnails.photo_field =
        AccountHelper.createSplitFieldByPoint(params, true);
      state.specifyModules = [state.advancedInfo.thumbnails.photo_field];
      break;
    default:
      (state.advancedInfo.thumbnails as any)[state.curFieldType] +=
        AccountHelper.createSplitFieldByPoint(params);
      break;
  }
}
function goBackOnly() {
  state.closeByButton = true;
  emits("onCloseEditor", props.info?.advanced, true);
}
function goBackSave() {
  state.closeByButton = true;
  checkDataError();
}
function checkDataError() {
  if (state.selectType !== "None") {
    const obj: any = {
      footer: "说明",
      photo_field: "图片",
      title: "标题"
    };
    const messageInfo = [];
    state.errorFieldMap = new Map();
    const specialFields = AccountHelper.findSpecialSplitByPointFields(
      projectInfo.value
    );
    for (let f in state.advancedInfo.thumbnails) {
      if (
        obj.hasOwnProperty(f) &&
        (state.advancedInfo.thumbnails as any)[f] === ""
      ) {
        messageInfo.push(obj[f]);
      }
      const data = (state.advancedInfo.thumbnails as any)[f];
      const regex = /\[(.*?)\]/g;
      const results: string[] = [];
      let match;
      while ((match = regex.exec(data)) !== null) {
        results.push(match[1]);
      }
      if (
        f !== "conditions" &&
        f !== "sql" &&
        data &&
        results[0] &&
        !specialFields.includes(results[0])
      ) {
        state.errorFieldMap.set(f, results[0]);
      }
    }
    if (messageInfo.length) {
      message.error(`${messageInfo.join(",")}字段不能为空！`);
      return;
    }
    if (state.errorFieldMap.size) {
      message.error(`红色标记的字段不存在，请检查后提交！`);
      return;
    }
    if (state.selectType === "Expression") {
      if (
        AccountHelper.hasErrDataCheck(
          state.advancedInfo.thumbnails.conditions,
          specialFields
        )
      )
        return;
      delete state.advancedInfo.thumbnails.sql;
    } else {
      if (
        AccountHelper.hasErrDataCheck(
          state.advancedInfo.thumbnails.sql,
          specialFields,
          true
        )
      )
        return;
      delete state.advancedInfo.thumbnails.conditions;
    }
  } else {
    state.advancedInfo.thumbnails = {} as ImageTextInfoDto;
  }
  emits("onCloseEditor", state.advancedInfo);
}
onBeforeUnmount(() => {
  // console.log('图文编辑器页面销毁前', state.advancedInfo, props.info?.advanced);
  // if (!state.closeByButton) {
  //   let changeData: any = [];
  //   AccountHelper.checkTwoObjDataSame(
  //     state.advancedInfo,
  //     props.info?.advanced,
  //     changeData
  //   );
  //   console.log('检查对象重复结果', changeData);
  //   if (!changeData.length) return;
  //   Modal.confirm({
  //     title: '您已修改数据！！',
  //     content: `是否保存【${props.info.name}】图文编辑数据？`,
  //     onOk: () => {
  //       console.log('待保存数据', state.advancedInfo);
  //       checkDataError();
  //       store.storeCardInfoData(
  //         'advanced',
  //         state.advancedInfo,
  //         state.curModule as any,
  //         {},
  //         () => {
  //           // emits('onUpdate');
  //         }
  //       );
  //     }
  //   });
  // }
});
onUnmounted(() => {
  state.projectInfo = null;
  console.log("ImageTextEditor组件卸载", state);
});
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
