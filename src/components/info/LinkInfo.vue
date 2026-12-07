<template>
  <div style="height: 100%">
    <InfoCard :info="info.item" :contentStyle="{ height: cardHeight }">
      <CompactForm
        :infoType="'link'"
        :formArray="formState.formArray"
        :formGroup="formState.formGroup"
        :calcArrayType="'Button'"
        :indexDto="{
          curIndex: info.index
        }"
        :displayCollapsePanel="state.activeCollapseKey"
        :belongToList="belongToList"
        @btnClick="handleBtnClick"
        @syncNameChange="syncNameChange"
        @valueChange="onFormValueChange"
      ></CompactForm>
    </InfoCard>
    <LinkEditor
      v-if="state.isShowLinkEditor"
      :openModal="state.isShowLinkEditor"
      :curModule="state.curModule"
      :info="formState.formGroup"
      :index="info.index"
      @onCloseEditor="onCloseEditor"
    ></LinkEditor>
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
import { defaultI18nDatas } from "@/model/const/language";
import {
  AccountDto,
  BaseInfoDto,
  BasicFormItemDto,
  CatalogModuleInfoDto,
  FillConditionPropertiesDto,
  LinkInfoDto,
  ModuleInfoDto
} from "@/model/account-model";
import { LinkInfoFormArray } from "@/model/const/form";
import { AccountHelper } from "@/utils/account-helper";
import { WithNil } from "@/model/basic-model";
import { klona } from "klona";
import { merge } from "lodash-es";
import { message } from "ant-design-vue";

defineOptions({ name: "LinkInfo" });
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
  isShowLinkEditor: boolean;
  activeCollapseKey: string[];
}>({
  projectInfo: null,
  curModule: null,
  translateDatas: defaultI18nDatas,
  isShowLinkEditor: false,
  activeCollapseKey: ["Base", "Button"]
});
const formState = reactive<{
  formGroup: LinkInfoDto;
  formArray: any;
}>({
  formGroup: LinkInfoDto.create(),
  formArray: LinkInfoFormArray
});

const timer = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
});
watch(
  () => props.info,
  (currentValue, prevValue) => {
    console.log("watch监听Link的props.info变化", currentValue, prevValue);
    if (currentValue && currentValue.item) {
      // state.projectInfo = klona(store.accountList[store.accountIndex]);

      if (currentValue.mode === "click") {
        state.isShowLinkEditor = false;
      } else if (currentValue.mode === "dbClick" && !state.isShowLinkEditor) {
        // 双击展示编辑器
        state.isShowLinkEditor = true;
      } else {
        // 返回关闭编辑器
        state.isShowLinkEditor = false;
      }
    }
  },
  {
    immediate: true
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
  const inputProps = toRefs(props);
  const passedInInfo = inputProps.info.value;
  if (passedInInfo) {
    // 获取单击传入的值
    formState.formGroup =
      passedInInfo?.item?.rid !== formState.formGroup?.rid
        ? passedInInfo.item
        : formState.formGroup;
    formState.formArray = props.formArray || LinkInfoFormArray;
  }
  if (!formState.formGroup) {
    formState.formGroup = AccountHelper.getDefaultDto("link");
  }
  formState.formArray = { ...formState.formArray };
  const dto = LinkInfoDto.create();
  AccountHelper.handleDefectField(formState.formGroup, dto);
  console.log("LinkInfo值监听触发", formState.formGroup);
  if (
    formState.formGroup &&
    (!formState.formGroup.button?.languages ||
      !Object.keys(formState.formGroup.button?.languages).length)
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
});
function handleBtnClick(item: BasicFormItemDto) {
  switch (item.name) {
    case "properties_class_name":
      state.isShowLinkEditor = true;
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
  await nextTick();
  AccountHelper.handleFillNameChange(
    formState.formGroup,
    oldName,
    formState.formGroup.name,
    "DataLink"
  );
}
function onCloseEditor(data: LinkInfoDto, backOnly = false) {
  state.isShowLinkEditor = false;
  if (data) {
    formState.formGroup = data;
    if (backOnly) return;
    console.log("返回编辑器触发保存", data);
    if (state.curModule && state.curModule.module) {
      const curModule = klona(state.curModule.module);
      curModule.Links.splice(
        toRefs(props).info.value.index,
        1,
        toRaw(formState.formGroup)
      );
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
      if (!backOnly) emits("onUpdate");
    }
  }
}
function onFormValueChange(data: LinkInfoDto, changeProps: any) {
  console.log("校验后表单数据", data);
  debounceSave(data, 0, changeProps);
}

const debounceSave = (formValue: any, delay: number, changeProps?: any) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    if (!projectInfo.value || !state.curModule || !state.curModule.module)
      return;
    let selectedDatas: BaseInfoDto[] = [];
    if (props.isBatchSelect) {
      selectedDatas = klona(props.batchSelectDatas) as BaseInfoDto[];
      selectedDatas.forEach((e: any) => {
        Object.entries(changeProps).forEach(([key, value]: [any, any]) => {
          if (key === "base") {
            // Object.assign(e, value);
            merge(e, value);
          } else {
            // Object.assign(e[key], value);
            merge(e[key], value);
          }
        });
        if (e.hasOwnProperty("caIndex") && e.hasOwnProperty("moIndex")) {
          projectInfo.value.catalogs[e.caIndex].modules[e.moIndex].Links[
            e.index
          ] = klona(e);
        } else {
          state.curModule!.module!.Links[e.index] = klona(e);
        }
      });
      console.log("批量修改属性后", selectedDatas);
    } else {
      state.curModule.module.Links[props.info.index] = klona(formValue);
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
  // 清空所有大对象引用，帮助GC快速回收
  state.curModule = null;
  state.projectInfo = null;
  state.translateDatas = {};
  formState.formGroup = LinkInfoDto.create();
  formState.formArray = toRaw(LinkInfoFormArray);
});
</script>
<style scoped lang="less"></style>
