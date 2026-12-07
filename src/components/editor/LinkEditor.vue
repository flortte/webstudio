<template>
  <div>
    <a-modal
      ref="editModalRef"
      width="55vw"
      title="链接编辑器"
      v-model:open="state.open"
      :destroy-on-close="true"
      :maskClosable="false"
      :wrap-style="{ overflow: 'hidden' }"
      :bodyStyle="{
        height: '60vh',
        overflow: 'auto'
      }"
      :centered="true"
      @ok="goBackSave"
      @cancel="goBackOnly"
    >
      <a-form
        v-if="state.linkInfo.properties"
        ref="formRef"
        name="edit"
        :model="state.linkInfo.properties"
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
          name="module"
          label="模块"
          v-if="state.selectType !== 'None'"
        >
          <a-select
            style="width: 100%"
            allow-clear
            show-search
            :filter-option="filterModuleOption"
            v-model:value="state.linkInfo.properties.module"
            @change="onSelectChange"
          >
            <a-select-opt-group
              v-for="item in state.fieldList"
              :key="item.Value"
              :label="item.Text"
            >
              <a-select-option
                v-for="mo in item.children"
                :key="mo.Value"
                :value="mo.Text"
                >{{ mo.Text }}</a-select-option
              >
            </a-select-opt-group>
          </a-select>
        </a-form-item>
        <a-form-item
          name="field_name"
          label="字段"
          v-if="state.selectType === 'SQLScript'"
        >
          <a-auto-complete
            v-model:value="state.linkInfo.properties.field_name"
            :options="state.autoParseItems"
            placeholder="请输入或选择字段"
            :filter-option="filterOption"
            allow-clear
          />
        </a-form-item>
        <InsertArgument
          v-if="state.selectType !== 'None'"
          :type="'dynamic'"
          :textareaRef="'conditionsRef'"
          :specifyModules="state.specifyModules"
          :value="
            state.linkInfo.properties[
              state.selectType === 'Expression' ? 'conditions' : 'sql'
            ]
          "
          :curModule="curModule"
          :insertFieldsVisible="state.selectType === 'Expression'"
          :insertHashVisible="true"
          :insertFunctionsVisible="true"
          @onInsertValueChange="onInsertValueChange($event, 'dynamic')"
          @onValueChange="handleSqlChange"
        >
        </InsertArgument>
      </a-form>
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
  onUnmounted,
  onBeforeUnmount,
  watch,
  toRaw
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { message, Modal } from "ant-design-vue";
import { LeftOutlined } from "@ant-design/icons-vue";
import { SelectItemDto, WithNil } from "@/model/basic-model";
import {
  AccountDto,
  CatalogModuleInfoDto,
  LinkConditionPropertiesDto,
  LinkInfoDto
} from "@/model/account-model";
import { ListContentEditorType } from "#/form";
import { RootTreeNodeType } from "@/model/const/tree";
import { isNil, pick } from "lodash-es";
import { AccountHelper } from "@/utils/account-helper";
import { klona } from "klona";

defineOptions({ name: "LinkEditor" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  index: Number,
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
const state = reactive<{
  open: boolean;
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  linkInfo: LinkInfoDto;
  selectType: ListContentEditorType;
  allowDataType: WithNil<string[]>;
  fieldList: SelectItemDto[];
  autoParseItems: { value: string }[];
  rootNodeType: RootTreeNodeType[];
  specifyModules: string[];
  closeByButton: boolean;
}>({
  open: false,
  projectInfo: null,
  curModule: null,
  linkInfo: LinkInfoDto.create(),
  selectType: "None",
  allowDataType: [],
  fieldList: [],
  autoParseItems: [],
  rootNodeType: ["dictionaries", "space", "system"],
  specifyModules: [],
  closeByButton: false
});
const timer = ref();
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
    label: "SQL脚本",
    value: "SQLScript"
  }
];
const projectInfo = computed(() => store.accountList[store.accountIndex]);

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
const filterModuleOption = (input: string, option: any) => {
  // console.log("过滤数据", input, option);
  if (Array.isArray(option?.options)) return false;
  return option.value.indexOf(input) >= 0;
};
const filterOption = (value: string, option: any) => {
  if (!state.autoParseItems.length) return false;
  return option.value.toUpperCase().indexOf(value.toUpperCase()) !== -1;
};
function initEditor() {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  state.curModule = klona(props.curModule) as any;
  state.linkInfo = klona(toRefs(props).info.value) as LinkInfoDto;
  state.selectType = state.linkInfo.properties_class_name || "None";
  if (!state.linkInfo.properties) {
    state.linkInfo.properties = LinkConditionPropertiesDto.create();
  }
  state.specifyModules = state.linkInfo.properties.module
    ? [state.linkInfo.properties.module]
    : [];
  if (state.selectType === "SQLScript") {
    state.autoParseItems =
      AccountHelper.extractSqlData(state.linkInfo.properties?.sql)?.map(e => {
        return { value: e };
      }) || [];
  }
  state.fieldList =
    projectInfo.value?.catalogs.map(e => {
      const dto = new SelectItemDto(e.name, e.rid, true, e);
      if (e.modules.length) {
        dto.children = e.modules.map(
          mo => new SelectItemDto(mo.name, mo.rid, true, mo)
        );
      } else {
        dto.children = [];
      }
      return dto;
    }) || [];
  console.log("链接编辑器监听值触发", state.linkInfo);
}
function onRadioChange(e: Event) {
  state.linkInfo.properties_class_name = state.selectType;
}
function onSelectChange(value: string) {
  state.specifyModules = value ? [value] : [];
}
function onInsertValueChange(value: string, field: string) {
  // console.log('获取插入值', value);
  if (state.linkInfo.properties && field === "dynamic") {
    state.linkInfo.properties[
      state.selectType === "Expression" ? "conditions" : "sql"
    ] = value;
  }
}
function handleSqlChange(value: string) {
  // console.log('条件输入值变化', value);
  state.linkInfo.properties[
    state.selectType === "Expression" ? "conditions" : "sql"
  ] = value;
  debounceSave(value, 1000);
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
  emits("onCloseEditor", props.info, true);
}
function goBackSave() {
  state.closeByButton = true;
  checkDataError();
}
function checkDataError() {
  let dto = LinkConditionPropertiesDto.create();
  let tempArr: string[] = [];
  let errorArr: string[] = [];
  let matchList: string[] = [];
  const specialFields = AccountHelper.findSpecialSplitByPointFields(
    projectInfo.value
  );
  let pickDto = null;
  switch (state.linkInfo.properties_class_name) {
    case "Expression":
      if (
        isNil(state.linkInfo.properties.module) ||
        state.linkInfo.properties.module === ""
      ) {
        message.error("模块不能为空!");
        return;
      }
      tempArr = AccountHelper.extractAtBracketContent(
        state.linkInfo.properties.conditions
      );
      matchList = AccountHelper.extractStrDataVerify(
        state.linkInfo.properties.conditions,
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
          const temp2 = state.linkInfo.properties.module;
          if (temp2 !== temp[0]) {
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
          state.linkInfo.properties.conditions,
          specialFields
        )
      )
        return;
      pickDto = pick(state.linkInfo.properties, ["module", "conditions"]);
      Object.assign(dto, pickDto);
      break;
    case "SQLScript":
      if (
        state.linkInfo.properties.field_name === "" ||
        state.linkInfo.properties.module === ""
      ) {
        message.error("模块和字段不能为空!");
        return;
      }
      tempArr = AccountHelper.extractAtBracketContent(
        state.linkInfo.properties.sql
      );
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
          state.linkInfo.properties.sql,
          specialFields,
          true
        )
      )
        return;
      pickDto = pick(state.linkInfo.properties, [
        "field_name",
        "module",
        "sql"
      ]);
      Object.assign(dto, pickDto);
      break;
    default:
      dto = {} as LinkConditionPropertiesDto;
      break;
  }
  state.linkInfo.properties = dto;
  emits("onCloseEditor", state.linkInfo);
}
onBeforeUnmount(() => {
  // console.log('链接编辑器页面销毁前', state.linkInfo, props.info);
  // if (!state.closeByButton) {
  //   let changeData: any = [];
  //   AccountHelper.checkTwoObjDataSame(state.linkInfo, props.info, changeData);
  //   console.log('检查对象重复结果', changeData);
  //   if (!changeData.length) return;
  //   Modal.confirm({
  //     title: '您已修改数据！！',
  //     content: `是否保存【${state.linkInfo.name}】链接数据？`,
  //     onOk: () => {
  //       console.log('待保存数据', state.linkInfo);
  //       checkDataError();
  //       store.storeCardInfoData(
  //         'link',
  //         state.linkInfo,
  //         state.curModule as any,
  //         { index: props.index },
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
</style>
