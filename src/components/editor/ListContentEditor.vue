<template>
  <div>
    <a-modal
      ref="editModalRef"
      width="50vw"
      title="列表内容编辑器"
      v-model:open="state.open"
      :destroy-on-close="true"
      :maskClosable="false"
      :wrap-style="{ overflow: 'hidden' }"
      @ok="goBackSave"
      @cancel="goBackOnly"
    >
      <a-form
        v-if="state.editInfo.items"
        ref="formRef"
        name="edit"
        :model="state.editInfo"
        layout="vertical"
      >
        <a-form-item name="type" label="类别">
          <a-radio-group
            v-model:value="state.selectType"
            :options="types"
            @change="onRadioChange"
          />
        </a-form-item>
        <a-form-item
          name="items"
          label="文本"
          v-if="state.selectType === 'Strings'"
        >
          <a-textarea
            v-model:value="state.editInfo.items.items"
            placeholder="请输入..."
            :rows="12"
            allow-clear
          />
        </a-form-item>
        <a-row :gutter="24" v-if="state.selectType === 'Expression'">
          <a-col span="16">
            <a-form-item name="field_name" label="字段">
              <a-input-group compact style="display: flex">
                <a-input
                  allow-clear
                  v-model:value="state.editInfo.items.field_name"
                  @change="handleFieldNameChange"
                ></a-input>
                <a-button @click="openSelectModal('field_name')">
                  <template #icon><EllipsisOutlined /></template>
                </a-button>
              </a-input-group>
            </a-form-item>
          </a-col>
          <a-col span="8">
            <a-form-item name="sort_kind" label="排序">
              <a-select
                allow-clear
                v-model:value="state.editInfo.items.sort_kind"
              >
                <a-select-option
                  v-for="item in sorts"
                  :key="item.value"
                  :value="item.value"
                  >{{ item.name }}</a-select-option
                >
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <InsertArgument
          v-if="state.selectType === 'Expression'"
          :type="'dynamic'"
          :textareaRef="'conditionsRef'"
          :value="state.editInfo.items.conditions"
          :specifyModules="state.specifyModules"
          :curModule="curModule"
          :insertFunctionsVisible="true"
          @onValueChange="handleSqlChange"
          @onInsertValueChange="onInsertValueChange($event, 'dynamic')"
        >
        </InsertArgument>
        <a-form-item
          name="field_name"
          label="字段"
          v-if="state.selectType === 'SQLScript'"
        >
          <a-auto-complete
            v-model:value="state.editInfo.items.field_name"
            :options="state.autoParseItems"
            placeholder="请输入或选择字段"
            :filter-option="filterOption"
            allow-clear
          />
          <!-- <a-input v-model:value="state.editInfo.items.field_name"></a-input> -->
        </a-form-item>
        <InsertArgument
          v-if="state.selectType === 'SQLScript'"
          :type="'dynamic'"
          :textareaRef="'sqlConditionsRef'"
          :value="state.editInfo.items.sql"
          :insertFieldsVisible="false"
          :insertFunctionsVisible="true"
          :curModule="curModule"
          @onValueChange="handleSqlChange"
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
      :params="state.curFieldTreeNode"
      :specifyModules="state.specifyModules"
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
  FieldEditItemsEditorDto,
  FieldEditPropertiesDto,
  FieldSortKindType,
  ImageTextInfoDto
} from "@/model/properties-model";
import { EditorAtConditionOptions, SortKindList } from "@/model/const/form";
import { AccountHelper } from "@/utils/account-helper";
import { ListContentEditorType } from "#/form";
import {
  AccountDto,
  BaseInfoDto,
  CatalogModuleInfoDto,
  FieldInfoDto,
  FieldTreeSelectDto,
  GroupInfoDto
} from "@/model/account-model";
import { SelectItemDto, WithNil } from "@/model/basic-model";
import { isNil, pick } from "lodash-es";
import { RootTreeNodeType } from "@/model/const/tree";
import { klona } from "klona";

defineOptions({ name: "ListContentEditor" });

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
const functionFormRef = ref();
const timer = ref();

const state = reactive<{
  open: boolean;
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  editInfo: FieldEditPropertiesDto;
  selectType: ListContentEditorType;
  isShowModal: boolean;
  curFieldType: string;
  specifyModules: string[];
  allowDataType: WithNil<string[]>;
  autoParseItems: { value: string }[];
  rootNodeType: RootTreeNodeType[];
  insertValue: WithNil<string>;
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
  closeByButton: boolean;
}>({
  open: false,
  projectInfo: null,
  curModule: null,
  editInfo: FieldEditPropertiesDto.create(),
  selectType: "None",
  isShowModal: false,
  curFieldType: "",
  specifyModules: [],
  allowDataType: null,
  autoParseItems: [],
  rootNodeType: ["dictionaries", "space", "system"],
  insertValue: null,
  curFieldTreeNode: null,
  closeByButton: false
});
const types = [
  {
    label: "无",
    value: "None"
  },
  {
    label: "固定",
    value: "Strings"
  },
  {
    label: "表达式",
    value: "Expression"
  },
  {
    label: "SQL脚本",
    value: "SQLScript"
  }
];
const sorts = SortKindList;
const projectInfo = computed(() => store.accountList[store.accountIndex]);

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
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  state.curModule = klona(props.curModule) as any;
});
const filterOption = (value: string, option: any) => {
  if (!state.autoParseItems.length) return false;
  return option.value.toUpperCase().indexOf(value.toUpperCase()) !== -1;
};
function initEditor() {
  state.editInfo = klona(
    toRefs(props).info.value?.edit
  ) as FieldEditPropertiesDto;
  state.selectType = state.editInfo.items_class_name || "None";
  if (!state.editInfo.items) {
    state.editInfo.items = FieldEditItemsEditorDto.create();
  }
  state.specifyModules = state.editInfo.items.field_name
    ? [state.editInfo.items.field_name]
    : [];
  if (state.selectType === "SQLScript") {
    state.autoParseItems =
      AccountHelper.extractSqlData(state.editInfo.items?.sql)?.map(e => {
        return { value: e };
      }) || [];
  }
  console.log("content列表内容编辑器监听值触发", props.info);
}
function onRadioChange(e: Event) {
  state.editInfo.items_class_name = state.selectType;
  if (!state.editInfo.items) return;
  if (state.selectType === "Expression") {
    state.editInfo.items.sort_kind = "lsFieldASC";
  } else if (state.selectType === "SQLScript") {
    state.editInfo.items.field_name = "";
  }
}
function openSelectModal(type: string) {
  if (type === "field_name") {
    state.allowDataType = [];
  } else {
    state.allowDataType = null;
  }
  state.isShowModal = true;
  state.curFieldType = type;
}
function onInsertValueChange(value: string, field: string) {
  console.log("获取插入值", value);
  state.insertValue = value;
  if (state.editInfo.items && field === "dynamic") {
    state.editInfo.items[
      state.selectType === "Expression" ? "conditions" : "sql"
    ] = value;
  }
}
function handleFieldNameChange(e: any) {
  if (isNil(e.target.value) || e.target.value === "") {
    state.specifyModules = [];
  }
}
function handleSqlChange(e: any) {
  if (!state.editInfo.items) return;
  state.editInfo.items[
    state.selectType === "Expression" ? "conditions" : "sql"
  ] = e;
  if (state.selectType === "SQLScript") {
    debounceSave(e, 1000);
  }
}
function onSaveField(params: FieldTreeSelectDto) {
  console.log("接收选中项", params);
  state.curFieldTreeNode = params;
  if (!state.editInfo.items) return;
  switch (state.curFieldType) {
    case "field_name":
      state.editInfo.items.field_name = AccountHelper.createSplitFieldByPoint(
        params,
        true
      );
      state.specifyModules = [state.editInfo.items.field_name];
      break;
  }
}
const debounceSave = (value: any, delay: number) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    state.autoParseItems =
      AccountHelper.extractSqlData(value)?.map(e => {
        return { value: e };
      }) || [];
  }, delay);
};
function goBackOnly() {
  state.closeByButton = true;
  emits("onCloseEditor", props.info?.edit, true);
}
function goBackSave() {
  state.closeByButton = true;
  checkDataError();
}
function checkDataError() {
  if (!state.editInfo.items) return;
  let dto = FieldEditItemsEditorDto.create();
  let tempArr: string[] = [];
  let errorArr: string[] = [];
  let matchList: string[] = [];
  dto.sort_kind = null;
  let pickDto = null;
  const specialFields = AccountHelper.findSpecialSplitByPointFields(
    projectInfo.value
  );
  console.log("所有特殊字段", specialFields);
  switch (state.editInfo.items_class_name) {
    case "Strings":
      if (
        isNil(state.editInfo.items.items) ||
        state.editInfo.items.items === ""
      ) {
        message.error("属性文本不能为空!");
        return;
      }
      dto.items = state.editInfo.items.items;
      break;
    case "Expression":
      if (
        isNil(state.editInfo.items.field_name) ||
        state.editInfo.items.field_name === ""
      ) {
        message.error("字段不能为空!");
        return;
      }
      if (!specialFields.includes(state.editInfo.items.field_name)) {
        message.error(
          `【${state.editInfo.items.field_name}】字段不存在，请检查后提交！`
        );
        return;
      }
      tempArr = AccountHelper.extractAtBracketContent(
        state.editInfo.items.conditions
      );
      matchList = AccountHelper.extractStrDataVerify(
        state.editInfo.items.conditions,
        specialFields,
        false,
        true
      ).filter(e => !tempArr.find(t => e === t));
      console.log("取出@[]中的字符", tempArr);
      if (tempArr.length) {
        tempArr.forEach(t => {
          const temp = t.split(".");
          if (
            !specialFields.includes(t) ||
            state.curModule?.module?.name !== temp[0]
          ) {
            if (!errorArr.find(e => e === t)) {
              errorArr.push(t);
            }
          }
        });
      }
      if (matchList.length) {
        matchList.forEach(t => {
          const temp = t.split(".");
          const temp2 = state.editInfo.items?.field_name?.split(".");
          if (temp2?.[0] !== temp[0]) {
            if (!errorArr.find(e => e === t)) {
              errorArr.push(t);
            }
          }
        });
      }
      if (errorArr.length) {
        const msg = errorArr.map(e => "【" + e + "】");
        message.error(
          `条件中有错误的数据字段${msg.toLocaleString()}，请检查后提交！`
        );
        return;
      }
      if (
        AccountHelper.hasErrDataCheck(
          state.editInfo.items.conditions,
          specialFields
        )
      )
        return;
      pickDto = pick(state.editInfo.items, [
        "field_name",
        "sort_kind",
        "conditions"
      ]);
      Object.assign(dto, pickDto);
      break;
    case "SQLScript":
      if (
        isNil(state.editInfo.items.field_name) ||
        state.editInfo.items.field_name === ""
      ) {
        message.error("字段不能为空!");
        return;
      }
      tempArr = AccountHelper.extractAtBracketContent(state.editInfo.items.sql);
      matchList = AccountHelper.extractStrDataVerify(
        state.editInfo.items.sql,
        specialFields,
        false,
        true
      ).filter(e => !tempArr.find(t => e === t));
      console.log("取出@[]中的字符", tempArr);
      if (tempArr.length) {
        tempArr.forEach(t => {
          const temp = t.split(".");
          if (
            !specialFields.includes(t) ||
            state.curModule?.module?.name !== temp[0]
          ) {
            if (!errorArr.find(e => e === t)) {
              errorArr.push(t);
            }
          }
        });
      }
      if (errorArr.length) {
        const msg = errorArr.map(e => "【" + e + "】");
        message.error(
          `条件中有错误的数据字段${msg.toLocaleString()}，请检查后提交！`
        );
        return;
      }
      if (
        AccountHelper.hasErrDataCheck(
          state.editInfo.items.sql,
          specialFields,
          true
        )
      )
        return;
      pickDto = pick(state.editInfo.items, ["field_name", "sql"]);
      Object.assign(dto, pickDto);
      break;
    default:
      dto = {} as FieldEditItemsEditorDto;
      break;
  }
  state.editInfo.items = dto;
  emits("onCloseEditor", state.editInfo);
}
onBeforeUnmount(() => {
  // console.log('items编辑器页面销毁前', state.editInfo, props.info?.edit);
  // if (!state.closeByButton) {
  //   let changeData: any = [];
  //   AccountHelper.checkTwoObjDataSame(
  //     state.editInfo,
  //     props.info?.edit,
  //     changeData
  //   );
  //   console.log('检查对象重复结果', changeData);
  //   if (!changeData.length) return;
  //   Modal.confirm({
  //     title: '您已修改数据！！',
  //     content: `是否保存【${props.info.name}】列表内容数据？`,
  //     onOk: () => {
  //       console.log('待保存数据', state.editInfo);
  //       checkDataError();
  //       store.storeCardInfoData(
  //         'edit',
  //         state.editInfo,
  //         state.curModule as any,
  //         { parentIndex: props.info.groupIndex, index: props.info.index },
  //         () => {
  //           // emits('onUpdate');
  //         }
  //       );
  //     }
  //   });
  // }
});
onUnmounted(() => {
  clearTimeout(timer.value);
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
