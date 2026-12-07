<template>
  <div style="height: 100%">
    <InfoCard :info="info.item" :contentStyle="{ height: cardHeight }">
      <CompactForm
        ref="InfoFormRef"
        :infoType="'module'"
        :formArray="formState.formArray"
        :formGroup="formState.formGroup"
        :displayCollapsePanel="state.activeCollapseKey"
        :belongToList="belongToList"
        @btnClick="handleBtnClick"
        @syncNameChange="syncNameChange"
        @valueChange="onFormValueChange"
      ></CompactForm>
    </InfoCard>
    <ImageTextEditor
      v-if="state.isShowImageTextEditor"
      :openModal="state.isShowImageTextEditor"
      :info="formState.formGroup"
      :curModule="state.curModule"
      @onCloseEditor="(data, backOnly) => onCloseEditor(data, backOnly)"
    ></ImageTextEditor>
    <TextAreaEditor
      v-else-if="state.isShowViewSqlEditor"
      :openModal="state.isShowViewSqlEditor"
      :infoValue="formState.formGroup?.view_sql"
      @onCloseEditor="(data, backOnly) => onCloseEditor(data, backOnly)"
    ></TextAreaEditor>
    <IfConditions
      v-else
      :type="'module'"
      :openModal="state.isShowConditionsEditor"
      :info="formState.formGroup.advanced?.conditions_config"
      :curModule="state.curModule"
      @saveConfig="saveConfig"
    ></IfConditions>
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
import { ModuleInfoFormArray } from "@/model/const/form";
import {
  AccountDto,
  AppViewModuleDesignDto,
  BaseInfoDto,
  BasicFormItemDto,
  CatalogModuleInfoDto,
  ConditionsConfigDto,
  ModuleInfoDto
} from "@/model/account-model";
import { AdvancedPropertiesDto } from "@/model/properties-model";
import { WithNil } from "@/model/basic-model";
import { klona } from "klona";
import { AccountHelper } from "@/utils/account-helper";
import { merge } from "lodash-es";
import { message } from "ant-design-vue";

defineOptions({ name: "ModuleInfo" });

const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  mode: {
    type: String, // add / edit / catalog-edit
    default: ""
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

defineExpose({ onFormValidateChange });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  translateDatas: Record<string, any>;
  isShowImageTextEditor: boolean;
  isShowConditionsEditor: boolean;
  activeCollapseKey: string[];
  isShowViewSqlEditor: boolean;
  btnItem: WithNil<BasicFormItemDto>;
  isChangeName: boolean;
}>({
  projectInfo: null,
  curModule: null,
  translateDatas: defaultI18nDatas,
  isShowImageTextEditor: false,
  isShowConditionsEditor: false,
  activeCollapseKey: [
    "Base",
    "AppViewProperties",
    "BehaviorProperties",
    "AdvancedProperties",
    "ViewSQL"
  ],
  isShowViewSqlEditor: false,
  btnItem: null,
  isChangeName: false
});
const formState = reactive<{
  formGroup: ModuleInfoDto;
  formArray: any;
}>({
  formGroup: ModuleInfoDto.create(),
  formArray: ModuleInfoFormArray
});

const timer = ref();
const InfoFormRef = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  console.log("模块初始化");
  initModuleData();
  handleSpecialFieldProps();
});
watch(
  () => props.info,
  (currentValue, prevValue) => {
    if (currentValue?.item?.rid !== prevValue?.item?.rid) {
      initModuleData();
    }
    console.log("watch监听ModuleInfo的props.info变化", formState);
  },
  { deep: false }
);
watch(
  () => props.formArray,
  (currentValue, prevValue) => {
    if (currentValue) {
      console.log("ModuleInfo---监听到formArray动态变化", currentValue);
      formState.formArray = currentValue;
    }
  }
);
watch(
  () => store.curModule,
  (currentValue, prevValue) => {
    if (currentValue?.module?.rid !== prevValue?.module?.rid) {
      console.log("监听到store.curModule动态变化", currentValue);
      initModuleData();
    }
  }
);
// 初始化存储当前模块信息
function initModuleData() {
  if (props.mode === "catalog-edit") {
    // 取当前编辑的模块信息
    state.curModule = new CatalogModuleInfoDto(
      props.info.item,
      props.info.parentIndex,
      props.info.index,
      "update",
      null,
      null,
      store.accountIndex
    );
    console.log("手动构建curModule", props.info, state.curModule);
  } else {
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
  }
  formState.formArray = props.formArray || ModuleInfoFormArray;
  if (props.info?.item?.rid !== formState.formGroup?.rid) {
    formState.formGroup = props.info?.item as ModuleInfoDto;
    handleFormData();
  }
  if (props.outControlCollapseKey.length) {
    state.activeCollapseKey = props.outControlCollapseKey as string[];
  } else {
    state.activeCollapseKey = [
      "Base",
      "AppViewProperties",
      "BehaviorProperties",
      "AdvancedProperties",
      "ViewSQL"
    ];
  }
}
function handleFormData() {
  if (!formState.formGroup.hasOwnProperty("app_view")) {
    formState.formGroup.app_view = AppViewModuleDesignDto.create();
  }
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
  handleSpecialFieldProps();
  state.isShowImageTextEditor = false;
}
function handleSpecialFieldProps() {
  Object.entries(formState.formArray).forEach(([key, e]: [string, any]) => {
    if (key === "Base" || key === "AppViewProperties") {
      e.forEach((ele: any) => {
        ele.forEach((props: BasicFormItemDto) => {
          if (props.name === "title_field") {
            props.options = formState.formGroup.groups
              ?.filter(g => !g.is_table)
              ?.map(g => {
                return {
                  label: g.caption,
                  options: g.fields.map(f => {
                    return {
                      value: f.name,
                      label: f.caption
                    };
                  })
                };
              });
          }
        });
      });
    }
  });
  formState.formArray = { ...formState.formArray };
}
function handleBtnClick(item: BasicFormItemDto) {
  state.btnItem = item;
  switch (item.name) {
    case "advanced.thumbnails_class_name":
      console.log("thumbnails触发");
      state.isShowImageTextEditor = true;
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
async function syncNameChange(oldName: string) {
  console.log("同步修改", oldName, formState.formGroup.name);
  if (oldName === formState.formGroup.name) {
    message.warning("名称未修改，无需更新！");
    return;
  }
  state.isChangeName = true;
  await nextTick();
  AccountHelper.handleModuleNameChange(
    oldName,
    formState.formGroup.name,
    formState.formGroup,
    state.curModule
  );
  state.isChangeName = false;
  emits("onUpdateAll");
}
function onCloseEditor(data: AdvancedPropertiesDto, backOnly = false) {
  if (state.btnItem?.name === "view_sql") {
    state.isShowViewSqlEditor = false;
    if (backOnly) return;
    formState.formGroup.view_sql = data as any;
  } else {
    state.isShowImageTextEditor = false;
    if (backOnly) return;
    formState.formGroup.advanced = data;
  }
  // 从左侧菜单目录点进来
  if (props.mode === "catalog-edit" && state.curModule) {
    store.storeCurModule(
      {
        module: toRaw(formState.formGroup),
        catalogIndex: state.curModule.catalogIndex,
        moduleIndex: state.curModule.moduleIndex,
        type: "update",
        accountIndex: store.accountIndex
      },
      true
    );
  } else {
    // 账套检查或校验后从查询列表点进来的
    if (!projectInfo.value) return;
    projectInfo.value.catalogs[props.info.parentIndex].modules[
      props.info.index
    ] = klona(formState.formGroup);
    store.setAccountList("set", projectInfo.value);
  }
  if (!backOnly) emits("onUpdate", formState.formGroup);
}
function onFormValidateChange(
  successCb: (value: any) => void,
  errorCb: (error: any) => void
) {
  InfoFormRef.value.onFormValidateChange(
    (value: any) => {
      successCb(value);
    },
    (error: any) => {
      errorCb(error);
    }
  );
}
function onFormValueChange(data: ModuleInfoDto, changeProps: any) {
  console.log("ModuleInfo---校验后存储表单数据", data);
  const baseChanges = changeProps?.base;
  const onlyNameChanged =
    baseChanges &&
    Object.keys(baseChanges).length === 1 &&
    baseChanges.hasOwnProperty("name");
  state.isChangeName = onlyNameChanged;
  if (onlyNameChanged) {
    // 仅name变更时直接跳过普通debounceSave的全量深拷贝逻辑
    return;
  }
  debounceSave(data, 0, changeProps);
}
function saveConfig(config: ConditionsConfigDto) {
  state.isShowConditionsEditor = false;
  if (!config) return;
  formState.formGroup.advanced.conditions_config = config;
  debounceSave(formState.formGroup, 0);
}
const debounceSave = (formValue: any, delay: number, changeProps?: any) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    if (state.isChangeName) {
      state.isChangeName = false;
      return;
    }
    let selectedDatas: BaseInfoDto[] = [];
    let curModuleDto: WithNil<ModuleInfoDto> = null;
    // 账套检查或校验后从查询列表点进来的，批量修改的
    if (!projectInfo.value) return;
    const onlyNameChanged =
      changeProps?.base?.name && Object.keys(changeProps.base).length === 1;
    if (props.isBatchSelect) {
      selectedDatas = toRaw(props.batchSelectDatas) as BaseInfoDto[];
      selectedDatas.forEach((e: any) => {
        Object.entries(changeProps).forEach(([key, value]) => {
          if (key === "base") {
            // 仅name变更时直接赋值，不走merge全量遍历
            if (onlyNameChanged) {
              e.name = changeProps.base.name;
            } else {
              merge(e, value);
            }
          } else {
            if (onlyNameChanged) {
              e[key].name = changeProps.base.name;
            } else {
              merge(e[key], value);
            }
          }
        });
        if (e.rid === state.curModule?.module?.rid) {
          curModuleDto = e;
        }
        // 仅name变更时，不需要全量深拷贝整个模块对象
        if (onlyNameChanged) {
          projectInfo.value.catalogs[props.info.parentIndex].modules[
            e.index
          ].name = e.name;
        } else {
          projectInfo.value.catalogs[props.info.parentIndex].modules[e.index] =
            klona(e);
        }
      });
      console.log("批量修改属性后", selectedDatas);
    } else {
      if (formValue.rid === state.curModule?.module?.rid) {
        curModuleDto = formValue;
      }
      // 单字段name变更，跳过全量klona
      if (onlyNameChanged) {
        projectInfo.value.catalogs[props.info.parentIndex].modules[
          props.info.index
        ].name = formValue.name;
      } else {
        projectInfo.value.catalogs[props.info.parentIndex].modules[
          props.info.index
        ] = klona(formValue);
      }
    }
    if (state.curModule) {
      store.storeCurModule(
        {
          module: toRaw(curModuleDto),
          catalogIndex: state.curModule.catalogIndex,
          moduleIndex: state.curModule.moduleIndex,
          type: "update",
          accountIndex: store.accountIndex
        },
        false,
        false
      );
    }
    store.setAccountList("set", projectInfo.value);
    emits("onUpdate", formValue, selectedDatas);
  }, delay);
};
onUnmounted(() => {
  clearTimeout(timer.value);
  // 清空所有响应式大对象引用，帮助GC快速回收
  state.curModule = null;
  state.translateDatas = {};
  state.isShowImageTextEditor = false;
  state.isShowConditionsEditor = false;
  state.isShowViewSqlEditor = false;
  formState.formGroup = ModuleInfoDto.create();
  formState.formArray = {};
  InfoFormRef.value = null;
});
</script>
<style scoped lang="less"></style>
