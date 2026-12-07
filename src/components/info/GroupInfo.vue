<template>
  <div style="height: 100%">
    <InfoCard :info="info.item" :contentStyle="{ height: cardHeight }">
      <CompactForm
        :infoType="'groups'"
        :formArray="formState.formArray"
        :formGroup="formState.formGroup"
        :indexDto="{
          groupIndex: info.groupIndex
        }"
        :displayCollapsePanel="formState.displayCollapsePanel"
        :belongToList="belongToList"
        @btnClick="handleBtnClick"
        @syncNameChange="syncNameChange"
        @valueChange="onFormValueChange"
      ></CompactForm>
    </InfoCard>
    <ImageEditor
      v-if="state.isShowImageEditor"
      :openModal="state.isShowImageEditor"
      :info="formState.formGroup"
      @onCloseEditor="onCloseEditor"
    ></ImageEditor>
    <TextAreaEditor
      v-else-if="state.isShowViewSqlEditor"
      :openModal="state.isShowViewSqlEditor"
      :infoValue="formState.formGroup?.db?.view_sql"
      @onCloseEditor="onCloseEditor"
    ></TextAreaEditor>
  </div>
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  onMounted,
  watchEffect,
  toRaw,
  toRefs,
  onUnmounted,
  watch,
  computed,
  nextTick
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { defaultI18nDatas } from "@/model/const/language";
import { GroupInfoFormArray } from "@/model/const/form";
import {
  AccountDto,
  BaseInfoDto,
  BasicFormItemDto,
  CatalogModuleInfoDto,
  ConditionalResponderDto,
  ConditionsConfigDto,
  GroupInfoDto,
  ModuleInfoDto
} from "@/model/account-model";
import { AdvancedPropertiesDto } from "@/model/properties-model";
import { AccountHelper } from "@/utils/account-helper";
import { WithNil } from "@/model/basic-model";
import { klona } from "klona";
import { merge } from "lodash-es";
import { message } from "ant-design-vue";

defineOptions({ name: "GroupInfo" });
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
const emits = defineEmits(["onUpdate", "onUpdateAll"]);

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  isShowImageEditor: boolean;
  activeCollapseKey: string[];
  isShowConditionsEditor: boolean;
  isShowViewSqlEditor: boolean;
  btnItem: WithNil<BasicFormItemDto>;
  isChangeName: boolean;
}>({
  projectInfo: null,
  curModule: null,
  isShowImageEditor: false,
  activeCollapseKey: [
    "Base",
    "DBProperties",
    "EditProperties",
    "ViewProperties",
    "SearchProperties",
    "AdvancedProperties"
  ],
  isShowConditionsEditor: false,
  isShowViewSqlEditor: false,
  btnItem: null,
  isChangeName: false
});
const formState = reactive<{
  formGroup: GroupInfoDto;
  formArray: any;
  displayCollapsePanel: string[];
}>({
  formGroup: GroupInfoDto.create(),
  formArray: GroupInfoFormArray,
  displayCollapsePanel: []
});

const timer = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  handleSpecialFieldProps();
});
watch(
  () => props.formArray,
  (currentValue, prevValue) => {
    if (currentValue) {
      console.log("监听到formArray动态变化", currentValue);
      formState.formArray = currentValue;
    }
  }
);
watchEffect(() => {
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
  if (props.info?.item?.rid !== formState.formGroup?.rid) {
    state.isShowImageEditor = false;
  }
  formState.formArray = props.formArray || GroupInfoFormArray;
  formState.formGroup = toRefs(props).info.value.item as GroupInfoDto;
  if (!formState.formGroup.is_table) {
    formState.displayCollapsePanel = ["Base", "EditProperties"];
  } else {
    formState.displayCollapsePanel = state.activeCollapseKey;
  }
  if (props.outControlCollapseKey.length) {
    formState.displayCollapsePanel = props.outControlCollapseKey as string[];
  }
  console.log("GroupInfo值监听触发", formState.formGroup);
  const dto = GroupInfoDto.create();
  AccountHelper.handleDefectField(formState.formGroup, dto);
  handleSpecialFieldProps();
  if (
    !formState.formGroup.languages ||
    !Object.keys(formState.formGroup.languages).length
  ) {
    formState.formGroup.languages = {};
    store.curLanguages.forEach((e: string) => {
      if (e === "$00000804") {
        formState.formGroup.languages[e] = formState.formGroup.name;
      } else {
        formState.formGroup.languages[e] = "";
      }
    });
  }
});
function handleSpecialFieldProps() {
  formState.formArray["DBProperties"].forEach((e: any) => {
    e.forEach((ele: any) => {
      if (ele.name === "parent_table") {
        ele.options = [];
        console.log(
          "parent_table",
          state.curModule?.module?.groups,
          formState.formGroup
        );
        state.curModule?.module?.groups.forEach(g => {
          if (g.is_table && g.rid !== formState.formGroup.rid) {
            ele.options.push({
              value: g.name,
              label: g.caption
            });
          }
        });
      }
    });
  });
  formState.formArray = { ...formState.formArray };
  // formState.formArray['EditProperties'].forEach((e: any) => {
  //   e.forEach((ele: any) => {
  //     if (ele.name === 'mode') {
  //       if (formState.formGroup.is_table) {
  //         ele.visible = true;
  //       } else {
  //         ele.visible = false;
  //       }
  //     }
  //   });
  // });
}
function handleBtnClick(item: BasicFormItemDto) {
  state.btnItem = item;
  switch (item.name) {
    case "advanced.snapshot_class_name":
      console.log("snapshot触发");
      state.isShowImageEditor = true;
      break;
    case "advanced.conditions_config.condition_name":
      console.log("config触发");
      state.isShowConditionsEditor = true;
      break;
    case "view_sql":
      console.log("view_sql触发");
      state.isShowViewSqlEditor = true;
      break;
    default:
      break;
  }
}
function syncNameChange(oldName: string) {
  console.log("同步修改", oldName, formState.formGroup.name);
  if (oldName === formState.formGroup.name) {
    message.warning("名称未修改，无需更新！");
    return;
  }
  setTimeout(() => {
    let oldF = null;
    let newF = null;
    if (formState.formGroup.is_table) {
      oldF = `${store.curModule?.module!.name}.${oldName}`;
      newF = `${store.curModule?.module!.name}.${formState.formGroup.name}`;
    }
    AccountHelper.handleGroupNameChange(
      oldName,
      formState.formGroup.name,
      oldF,
      newF
    );
    setTimeout(() => {
      const curModule = klona(store.curModule?.module);
      formState.formGroup =
        curModule?.groups[props.info.index] || formState.formGroup;
      props.info.item = klona(formState.formGroup);
      console.log(
        "异步更新name变化后的当前数据",
        formState.formGroup,
        props.info.item
      );
      emits("onUpdateAll");
    }, 100);
  }, 100);
}
function onCloseEditor(data: AdvancedPropertiesDto, backOnly = false) {
  if (state.btnItem?.name === "view_sql") {
    state.isShowViewSqlEditor = false;
    formState.formGroup.db.view_sql = data as any;
  } else {
    state.isShowImageEditor = false;
    formState.formGroup.advanced = data;
  }
  if (backOnly) return;
  if (state.curModule && state.curModule.module) {
    const curModule = klona(state.curModule.module);
    curModule.groups[props.info.index] = toRaw(formState.formGroup);
    store.storeCurModule(
      {
        module: toRaw(curModule),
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
function onFormValueChange(data: GroupInfoDto, changeProps: any) {
  console.log("校验后表单数据", data);
  if (changeProps?.["db"]?.hasOwnProperty("parent_table")) {
    changeProps["db"]["parent_table"] = null;
  }
  if (data?.db?.parent_table === undefined) {
    data.db.parent_table = null;
  }
  debounceSave(data, 0, changeProps);
}

const debounceSave = (formValue: any, delay: number, changeProps?: any) => {
  clearTimeout(timer.value);
  //设置定时器
  if (!state.curModule || !state.curModule.module) return;
  console.log("GroupInfo保存数据", state.curModule, props.info);
  let selectedDatas: BaseInfoDto[] = [];
  if (props.isBatchSelect) {
    // state.projectInfo = klona(store.accountList[store.accountIndex]);
    selectedDatas = klona(props.batchSelectDatas) as BaseInfoDto[];
    selectedDatas.forEach((e: any) => {
      Object.entries(changeProps).forEach(([key, value]) => {
        if (key === "base") {
          // Object.assign(e, value);
          merge(e, value);
        } else {
          // Object.assign(e[key], value);
          merge(e[key], value);
        }
      });
      if (e.hasOwnProperty("caIndex") && e.hasOwnProperty("moIndex")) {
        if (!projectInfo.value) return;
        projectInfo.value.catalogs[e.caIndex].modules[e.moIndex].groups[
          e.index
        ] = klona(e);
      } else {
        state.curModule!.module!.groups[e.index] = klona(e);
      }
    });
    console.log("批量修改属性后", selectedDatas);
  } else {
    state.curModule.module.groups[props.info.index] = toRaw(formValue);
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
};
function saveConfig(config: ConditionsConfigDto) {
  state.isShowConditionsEditor = false;
  formState.formGroup.advanced.conditions_config = config;
  debounceSave(formState.formGroup, 400);
}
onUnmounted(() => {
  clearTimeout(timer.value);
  // 清空所有响应式大对象引用，帮助GC快速回收
  state.curModule = null;
  state.projectInfo = null;
  state.btnItem = null;
  formState.formGroup = GroupInfoDto.create();
  formState.formArray = GroupInfoFormArray;
  // 清空所有编辑器弹窗状态，避免卸载后残留DOM引用
  state.isShowImageEditor = false;
  state.isShowConditionsEditor = false;
  state.isShowViewSqlEditor = false;
});
</script>
<style scoped lang="less"></style>
