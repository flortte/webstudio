<template>
  <div style="height: 100%">
    <InfoCard :info="info.item" :contentStyle="{ height: cardHeight }">
      <CompactForm
        :infoType="'fill'"
        :formArray="formState.formArray"
        :formGroup="formState.formGroup"
        :calcArrayType="'Button'"
        :indexDto="{
          curIndex: info.index
        }"
        :displayCollapsePanel="formState.displayCollapsePanel"
        :belongToList="belongToList"
        @btnClick="handleBtnClick"
        @syncNameChange="syncNameChange"
        @onCheckboxGroupChange="onCheckboxGroupChange"
        @valueChange="onFormValueChange"
      ></CompactForm>
    </InfoCard>
    <VxeFillEditor
      v-if="state.isShowFillEditor"
      :openModal="state.isShowFillEditor"
      :curModule="state.curModule"
      :info="formState.formGroup"
      :index="state.curIndex"
      @onCloseEditor="
        (data, backOnly) => onCloseEditor(data, 'properties', backOnly)
      "
      @onUpdate="onDataUpdate"
    >
    </VxeFillEditor>
    <FieldEditor
      v-if="state.isShowFieldEditor"
      :info="formState.formGroup"
      :isShowModal="state.isShowFieldEditor"
      @onSave="onSaveParams"
      @onCloseModal="onCloseEditor($event, 'params')"
    ></FieldEditor>
  </div>
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  toRefs,
  onMounted,
  watchEffect,
  toRaw,
  watch,
  onUnmounted,
  computed,
  nextTick
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { AutoTranslateDatas, defaultI18nDatas } from "@/model/const/language";
import {
  AccountDto,
  BaseInfoDto,
  BasicFormItemDto,
  CatalogModuleInfoDto,
  FillConditionPropertiesDto,
  FillInfoDto,
  ModuleInfoDto
} from "@/model/account-model";
import { FillInfoFormArray } from "@/model/const/form";
import { AccountHelper } from "@/utils/account-helper";
import { WithNil } from "@/model/basic-model";
import { klona } from "klona";
import { merge } from "lodash-es";
import { message } from "ant-design-vue";

defineOptions({ name: "FillInfo" });
const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  belongToList: {
    type: Array,
    default: []
  },
  formArray: {
    type: Object
  },
  outControlCollapseKey: {
    type: Array,
    default: []
  },
  isBatchSelect: {
    type: Boolean,
    default: false
  },
  batchSelectDatas: {
    type: Array,
    default: []
  },
  cardHeight: {
    type: String,
    default: ""
  }
});
const emits = defineEmits(["onUpdate"]);

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  translateDatas: Record<string, any>;
  isShowFillEditor: boolean;
  isShowFieldEditor: boolean;
  activeCollapseKey: string[];
  curIndex: number;
  curEditor: WithNil<BasicFormItemDto>;
}>({
  projectInfo: null,
  curModule: null,
  translateDatas: defaultI18nDatas,
  isShowFillEditor: false,
  isShowFieldEditor: false,
  activeCollapseKey: ["Base", "Button", "Attributes"],
  curIndex: 0,
  curEditor: null
});
const formState = reactive<{
  formGroup: FillInfoDto;
  formArray: any;
  displayCollapsePanel: string[];
}>({
  formGroup: FillInfoDto.create(),
  formArray: FillInfoFormArray,
  displayCollapsePanel: []
});

const timer = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  handleSpecialFieldProps();
  translateInfo();
});
watch(
  () => props.info,
  (currentValue, prevValue) => {
    console.log("watch监听Fill的props.info变化", currentValue, prevValue);
    if (currentValue && currentValue.item) {
      // state.projectInfo = klona(store.accountList[store.accountIndex]);
      if (currentValue.mode === "click") {
        state.isShowFillEditor = false;
      } else if (currentValue.mode === "dbClick" && !state.isShowFillEditor) {
        // 双击展示编辑器
        state.isShowFillEditor = true;
      } else {
        // 返回关闭编辑器
        state.isShowFillEditor = false;
      }
    }
  },
  {
    immediate: true
  }
);
watch(
  () => props.formArray,
  (currentValue, prevValue) => {
    if (currentValue) {
      console.log("监听到formArray动态变化", currentValue);
      formState.formArray = currentValue;
    }
  }
);
watchEffect(
  () => {
    switch (store.moduleBusinessType) {
      case "select":
        if (store.curModule && store.curModule.module) {
          state.curModule = klona(store.curModule);
        }
        break;
      case "verify":
        if (store.verifyModule?.module) {
          state.curModule = klona(store.verifyModule) as CatalogModuleInfoDto;
        }
        break;
      case "search":
        if (store.searchModule?.module) {
          state.curModule = klona(store.searchModule) as CatalogModuleInfoDto;
        }
        break;
      default:
        if (store.curModule && store.curModule.module) {
          state.curModule = klona(store.curModule);
        }
        break;
    }
    const inputProps = toRefs(props);
    const passedInInfo = inputProps.info.value;
    if (passedInInfo) {
      // 获取单击传入的值
      formState.formGroup =
        passedInInfo?.item?.rid !== formState.formGroup?.rid
          ? passedInInfo.item
          : formState.formGroup;
      state.curIndex = passedInInfo.index;
      formState.formArray = props.formArray || FillInfoFormArray;
    }
    if (!formState.formGroup) {
      formState.formGroup = AccountHelper.getDefaultDto("fill");
    }
    if (
      formState.formGroup &&
      formState.formGroup.attributes?.indexOf("faManual") === -1
    ) {
      formState.displayCollapsePanel = ["Base", "Attributes"];
    } else {
      formState.displayCollapsePanel = state.activeCollapseKey;
    }
    if (props.outControlCollapseKey.length) {
      formState.displayCollapsePanel = props.outControlCollapseKey as string[];
    }
    // 查漏补缺
    if (formState.formGroup) {
      const dto = FillInfoDto.create();
      AccountHelper.handleDefectField(formState.formGroup, dto);
      handleCheckboxGroupField();
      handleSpecialFieldProps();
    }
    if (
      formState.formGroup &&
      (!formState.formGroup?.button?.languages ||
        !Object.keys(formState.formGroup?.button?.languages).length)
    ) {
      formState.formGroup.button.languages = {};
      store.curLanguages.forEach((e: string) => {
        if (e === "$00000804") {
          formState.formGroup.button.languages[e] = formState.formGroup.name;
        } else {
          formState.formGroup.button.languages[e] = "";
        }
      });
    }
    console.log("FillInfo值监听触发", props, state.curModule);

    // }
  },
  {
    onTrigger(e) {
      // 所追踪数据更改时触发
      // console.log('所追踪数据更改时触发', e);
    }
  }
);
function handleSpecialFieldProps() {
  formState.formArray["Base"].forEach((e: any) => {
    e.forEach((ele: any) => {
      if (ele.name === "params") {
        ele.buttonText = formState.formGroup.params?.length ? "Params" : "None";
      }
    });
  });
  formState.formArray = { ...formState.formArray };
}
function handleCheckboxGroupField() {
  formState.formGroup.attributesList = AccountHelper.handleStringArrayData(
    formState.formGroup.attributes
  );
}
function onCheckboxGroupChange(value: string[], item: BasicFormItemDto) {
  if (item.name === "attributesList") {
    formState.formGroup.attributes = value.length
      ? `[${value.toLocaleString()}]`
      : "";
  }
}
function handleBtnClick(item: BasicFormItemDto) {
  state.curEditor = item;
  switch (item.name) {
    case "properties_class_name":
      state.isShowFillEditor = true;
      break;
    case "params":
      state.isShowFieldEditor = true;
      break;
    default:
      break;
  }
}
function translateInfo() {
  Object.entries(AutoTranslateDatas).forEach(([key, value]: [string, any]) => {
    state.translateDatas[key] = value?.["$00000409"];
  });
}
async function syncNameChange(oldName: string) {
  console.log("同步修改", oldName, formState.formGroup.name);
  if (oldName === formState.formGroup.name) {
    message.warning("名称未修改，无需更新！");
    return;
  }
  await nextTick();
  AccountHelper.handleFillNameChange(
    formState.formGroup,
    oldName,
    formState.formGroup.name,
    "DataFill"
  );
}
function onCloseEditor(data: FillInfoDto, type: string, backOnly = false) {
  console.log("onCloseEditor", data, backOnly);
  if (type === "properties") {
    state.isShowFillEditor = false;
    if (data) {
      formState.formGroup = toRaw(data);
      if (backOnly) return;
      if (state.curModule && state.curModule.module) {
        state.curModule.module.Fills.splice(
          state.curIndex,
          1,
          toRaw(formState.formGroup)
        );
        console.log("存储编辑数据", state.curModule);
        store.storeCurModule(
          {
            module: toRaw(state.curModule.module),
            catalogIndex: state.curModule.catalogIndex,
            moduleIndex: state.curModule.moduleIndex,
            type: "update",
            accountIndex: store.accountIndex
          },
          true
        );
        if (!backOnly) emits("onUpdate", formState.formGroup);
      }
    }
  } else {
    state.isShowFieldEditor = false;
  }
  if (state.curEditor) {
    AccountHelper.controlInputItemStyle(
      "fill",
      state.curEditor,
      formState.formGroup,
      data?.[state.curEditor.name],
      state.translateDatas
    );
  }
}
function onDataUpdate() {
  emits("onUpdate");
}
function onSaveParams(data: any) {
  debounceSave(data, 0);
}
function onFormValueChange(data: FillInfoDto, changeProps: any) {
  console.log("校验后表单数据", data, changeProps);
  if (changeProps.data?.hasOwnProperty("attributesList")) {
    const parseString = changeProps.data.attributesList.length
      ? `[${changeProps.data.attributesList.toLocaleString()}]`
      : "[]";
    changeProps.data.attributes = parseString;
  }
  debounceSave(data, 0, changeProps);
}
const debounceSave = (formValue: any, delay: number, changeProps?: any) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    if (!state.curModule || !projectInfo.value) return;
    if (!state.curModule || !state.curModule.module) return;
    let selectedDatas: BaseInfoDto[] = [];
    if (props.isBatchSelect) {
      selectedDatas = klona(props.batchSelectDatas) as BaseInfoDto[];
      selectedDatas.forEach((e: any) => {
        Object.entries(changeProps).forEach(([key, value]: [any, any]) => {
          if (key === "base") {
            if (value?.hasOwnProperty("attributesList")) {
              value.attributes = value.attributesList.length
                ? `[${value.attributesList.toLocaleString()}]`
                : "";
            }
            // Object.assign(e, value);
            merge(e, value);
          } else {
            // Object.assign(e[key], value);
            merge(e[key], value);
          }
        });
        if (e.hasOwnProperty("caIndex") && e.hasOwnProperty("moIndex")) {
          projectInfo.value.catalogs[e.caIndex].modules[e.moIndex].Fills[
            e.index
          ] = klona(e);
        } else {
          state.curModule!.module!.Fills[e.index] = klona(e);
        }
      });
      console.log("批量修改属性后", selectedDatas);
    } else {
      state.curModule.module.Fills[state.curIndex] = toRaw(formValue);
    }
    if (
      props.isBatchSelect &&
      props.batchSelectDatas[0]?.hasOwnProperty("caIndex")
    ) {
      store.setAccountList("set", projectInfo.value);
    } else {
      store.storeCurModule(
        {
          module: toRaw(state.curModule.module),
          catalogIndex: state.curModule.catalogIndex,
          moduleIndex: state.curModule.moduleIndex,
          type: "update",
          accountIndex: store.accountIndex
        },
        true
      );
    }
    emits("onUpdate", formValue, selectedDatas);
  }, delay);
};
onUnmounted(() => {
  clearTimeout(timer.value);
  // 清空所有响应式大对象引用，帮助GC快速回收
  state.curModule = null;
  state.translateDatas = {};
  state.isShowFillEditor = false;
  state.isShowFieldEditor = false;
  formState.formGroup = FillInfoDto.create();
  formState.formArray = FillInfoFormArray;
  state.curEditor = null;
});
</script>
<style scoped lang="less"></style>
