<template>
  <div>
    <a-modal
      ref="editModalRef"
      width="50vw"
      :title="IsVirtualField ? '虚拟字段公式编辑器' : '表达式编辑器'"
      v-model:open="state.open"
      :destroy-on-close="true"
      :maskClosable="false"
      :wrap-style="{ overflow: 'hidden' }"
      @ok="goBackSave"
      @cancel="goBackOnly"
    >
      <a-form
        ref="formRef"
        name="data"
        class="ant-advanced-search-form"
        :model="state.dataInfoForm"
        layout="vertical"
      >
        <a-form-item name="type" label="类别" v-if="!IsVirtualField">
          <a-radio-group
            v-model:value="state.selectType"
            :options="state.displayTypes"
            @change="onRadioChange"
          />
        </a-form-item>
        <template v-if="IsVirtualField || state.selectType === 'CalcField'">
          <a-form-item name="conditions" :labelCol="{ span: 24 }">
            <template v-slot:label>
              <div style="width: 100%" class="flex-between">
                <div>属性</div>
                <div class="flex">
                  <a-button-group size="small" style="margin-right: 8px">
                    <a-button
                      size="small"
                      :style="{
                        backgroundColor: 'transparent',
                        borderColor: token.colorBorder,
                        color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                        fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
                      }"
                      @click="insertConditions(item)"
                      v-for="item in operatorList"
                      :key="item"
                      >{{ item }}</a-button
                    >
                  </a-button-group>
                  <a-tooltip
                    title="除数字段保护"
                    v-if="state.selectType === 'CalcField'"
                  >
                    <a-button
                      size="small"
                      :style="{
                        backgroundColor: 'transparent',
                        borderColor: token.colorBorder,
                        color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                        fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
                      }"
                      class="special-button"
                      style="margin-right: 8px"
                      @click="state.showDivisorBtn = !state.showDivisorBtn"
                      ><svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 256 256"
                      >
                        <path d="M0 0h256v256H0z" fill="none" />
                        <path
                          fill="currentColor"
                          d="m58.34 101.66l-32-32a8 8 0 0 1 0-11.32l32-32a8 8 0 0 1 11.32 11.32L43.31 64l26.35 26.34a8 8 0 0 1-11.32 11.32m40 0a8 8 0 0 0 11.32 0l32-32a8 8 0 0 0 0-11.32l-32-32a8 8 0 0 0-11.32 11.32L124.69 64L98.34 90.34a8 8 0 0 0 0 11.32M200 40h-24a8 8 0 0 0 0 16h24v144H56v-64a8 8 0 0 0-16 0v64a16 16 0 0 0 16 16h144a16 16 0 0 0 16-16V56a16 16 0 0 0-16-16"
                        />
                      </svg>
                    </a-button>
                  </a-tooltip>
                  <a-button-group size="small">
                    <a-tooltip title="插入字段">
                      <a-button
                        size="small"
                        :style="{
                          backgroundColor: 'transparent',
                          borderColor: token.colorBorder,
                          color:
                            app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                          fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
                        }"
                        class="special-button"
                        @click="openSelectModal('is_table')"
                        ><CustomIcon
                          :name="'ios-code-working'"
                          size="18"
                        ></CustomIcon
                      ></a-button>
                    </a-tooltip>
                    <a-tooltip title="插入函数" v-if="!IsVirtualField">
                      <a-button
                        size="small"
                        :style="{
                          backgroundColor: 'transparent',
                          borderColor: token.colorBorder,
                          color:
                            app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                          fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
                        }"
                        class="special-button"
                        @click="openSelectModal('function')"
                        ><CustomIcon
                          :name="'iosinfiniteoutline'"
                          size="18"
                        ></CustomIcon
                      ></a-button>
                    </a-tooltip>
                  </a-button-group>
                </div>
              </div>
            </template>
            <a-textarea
              v-if="!IsVirtualField"
              id="conditionsRef"
              v-model:value="state.dataInfoForm.formula"
              placeholder="输入计算属性"
              :rows="4"
              allow-clear
            />
            <a-textarea
              v-else
              id="conditionsRef"
              v-model:value="state.dataInfoForm.definition"
              placeholder="输入计算属性"
              :rows="4"
              allow-clear
            />
          </a-form-item>
          <template v-if="state.showDivisorBtn">
            <a-form-item
              v-for="(str, index) in state.dataInfoForm.divisor_guard"
              :key="str"
              v-bind="formItemLayout"
              :name="['str', index, 'value']"
            >
              <a-input
                v-model:value="state.dataInfoForm.divisor_guard[index]"
                placeholder="请输入除数字段"
                style="width: 60%; margin-right: 8px"
              />
              <MinusCircleOutlined
                class="dynamic-delete-button"
                @click="removeDivisor(str)"
              />
            </a-form-item>
            <a-form-item label="" v-bind="formItemLayout">
              <a-button type="dashed" style="width: 60%" @click="addDivisor">
                <PlusOutlined />
                添加除数字段
              </a-button>
            </a-form-item>
          </template>
        </template>
        <template
          v-if="state.selectType === 'StatisticField' && !IsVirtualField"
        >
          <a-row :gutter="24">
            <a-col span="8">
              <a-form-item name="type" label="算法">
                <a-select allow-clear v-model:value="state.dataInfoForm.type">
                  <a-select-option
                    v-for="op in statisticTypeList"
                    :key="op"
                    :value="op"
                    >{{ op }}</a-select-option
                  >
                </a-select>
              </a-form-item>
            </a-col>
            <a-col span="16">
              <a-form-item name="field" label="字段">
                <a-input-group compact style="display: flex">
                  <a-input
                    :class="state.errFields?.length ? 'error-input' : ''"
                    v-model:value="state.dataInfoForm.field"
                  ></a-input>
                  <a-button
                    :class="state.errFields?.length ? 'error-input' : ''"
                    @click="openSelectModal('data_type')"
                  >
                    <template #icon><EllipsisOutlined /></template>
                  </a-button>
                </a-input-group>
              </a-form-item>
            </a-col>
          </a-row>
          <InsertArgument
            :type="'dynamic'"
            :textareaRef="'conditionsRef'"
            :value="state.dataInfoForm.conditions"
            :specifyModules="state.specifyModules"
            @onValueChange="onValueChange"
            @onInsertValueChange="onInsertValueChange($event, 'dynamic')"
          >
          </InsertArgument>
        </template>
      </a-form>
    </a-modal>
    <!-- 插入函数 -->
    <a-modal
      ref="modalRef"
      width="40vw"
      title="插入函数"
      v-model:open="state.openFunctionModal"
      :destroy-on-close="true"
      :wrap-style="{ overflow: 'hidden' }"
      :okButtonProps="{
        disabled: !state.functionForm
      }"
      @ok="handleFunction"
    >
      <a-form
        ref="functionFormRef"
        name="function"
        class="ant-advanced-search-form"
        :model="state.functionForm"
        :style="{ marginTop: '20px' }"
      >
        <a-form-item name="type" label="算法" required>
          <a-select
            allow-clear
            v-model:value="state.functionForm.type"
            @change="handleAlgorithmChange"
          >
            <a-select-option
              v-for="op in algorithmList"
              :key="op"
              :value="op"
              >{{ op }}</a-select-option
            >
          </a-select>
        </a-form-item>
        <a-form-item name="field" label="字段" required>
          <a-select allow-clear v-model:value="state.functionForm.field">
            <a-select-option
              v-for="item in state.filterFieldList"
              :key="item.name"
              :value="item.name"
              >{{ item.name }}</a-select-option
            >
          </a-select>
        </a-form-item>
        <a-form-item
          name="unit"
          label="单位"
          :required="['LUSum', 'RUSum'].includes(state.functionForm.type)"
          v-if="['LUSum', 'RUSum'].includes(state.functionForm.type)"
        >
          <a-select allow-clear v-model:value="state.functionForm.unit">
            <a-select-option
              v-for="item in state.filterUnitList"
              :key="item.name"
              :value="item.name"
              >{{ item.name }}</a-select-option
            >
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
    <FieldTree
      v-if="state.isShowModal"
      :isShowModal="state.isShowModal"
      :type="state.curFieldType"
      :allowDataType="state.allowDataType"
      :rootNodeType="state.rootNodeType"
      :specifyModules="state.specifyModules"
      :specifyConcatCurrent="true"
      :params="state.curFieldTreeNode"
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
import { message, Modal, theme } from "ant-design-vue";
import {
  MinusCircleOutlined,
  EllipsisOutlined,
  PlusOutlined
} from "@ant-design/icons-vue";
import { WithNil } from "@/model/basic-model";
import {
  AccountDto,
  AlgorithmTypeData,
  CatalogModuleInfoDto,
  FieldTreeSelectDto,
  ModuleInfoDto,
  OperatorTypeData,
  StatisticTypeData
} from "@/model/account-model";
import { FormulaEditorType } from "#/form";
import {
  DataPropertiesDto,
  FieldDataTypeDto,
  FieldViewPropertiesDto,
  FormulaEditorDto
} from "@/model/properties-model";
import { AccountHelper } from "@/utils/account-helper";
import { RootTreeNodeType } from "@/model/const/tree";
import { useAppStore } from "@/store/modules/app";
import { klona } from "klona";

defineOptions({ name: "FormulaEditor" });
interface DataInfoFormDto {
  type: WithNil<string>;
  field: WithNil<string>;
  formula: WithNil<string>;
  conditions?: WithNil<string>;
  definition?: WithNil<string>;
  // 除数字段保护
  divisor_guard: string[];
}
const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  IsVirtualField: {
    type: Boolean,
    default: false
  },
  curModule: {
    type: Object,
    default: {}
  },
  openModal: {
    type: Boolean,
    default: false
  },
  curEditor: {
    type: Object,
    default: {}
  }
});
const emits = defineEmits(["onCloseEditor"]);

const conditionsRef = ref();
const functionFormRef = ref();

const state = reactive<{
  open: boolean;
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  dataInfo: any; // DataPropertiesDto FieldViewPropertiesDto
  dataInfoForm: DataInfoFormDto;
  displayTypes: any[];
  selectType: FormulaEditorType;
  isShowModal: boolean;
  curFieldType: string;
  specifyModules: string[];
  openFunctionModal: boolean;
  functionForm: any;
  fieldList: FieldDataTypeDto[];
  filterFieldList: FieldDataTypeDto[];
  filterUnitList: FieldDataTypeDto[];
  allowDataType: WithNil<string[]>;
  rootNodeType: RootTreeNodeType[];
  dataConditionsLabels: any;
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
  errFields: string[];
  closeByButton: boolean;
  showDivisorBtn: boolean;
}>({
  open: false,
  projectInfo: null,
  curModule: null,
  dataInfo: DataPropertiesDto.create(),
  dataInfoForm: {
    type: "",
    field: "",
    formula: "",
    conditions: "",
    definition: "",
    divisor_guard: []
  },
  displayTypes: [],
  selectType: "None",
  isShowModal: false,
  curFieldType: "",
  specifyModules: [],
  openFunctionModal: false,
  functionForm: {
    type: "Sum",
    field: null,
    unit: null
  },
  fieldList: [],
  filterFieldList: [],
  filterUnitList: [],
  allowDataType: null,
  rootNodeType: ["dictionaries", "space", "system"],
  dataConditionsLabels: [],
  curFieldTreeNode: null,
  errFields: [],
  closeByButton: false,
  showDivisorBtn: false
});
const types = [
  {
    label: "无",
    value: "None"
  },
  {
    label: "计算",
    value: "CalcField"
  },
  {
    label: "统计",
    value: "StatisticField"
  }
];
const operatorList = OperatorTypeData;
const algorithmList = AlgorithmTypeData;
const statisticTypeList = StatisticTypeData;
const projectInfo = computed(() => store.accountList[store.accountIndex]);
const formItemLayout = {
  labelCol: {
    xs: { span: 24 },
    sm: { span: 4 }
  },
  wrapperCol: {
    xs: { span: 24 },
    sm: { span: 20 }
  }
};
const formItemLayoutWithOutLabel = {
  wrapperCol: {
    xs: { span: 24, offset: 0 },
    sm: { span: 20, offset: 4 }
  }
};
const removeDivisor = (item: string) => {
  if (!state.dataInfoForm.divisor_guard?.length)
    state.dataInfoForm.divisor_guard = [];
  const index = state.dataInfoForm.divisor_guard.indexOf(item);
  if (index !== -1) {
    state.dataInfoForm.divisor_guard.splice(index, 1);
  }
  console.log("当前除数列表", state.dataInfoForm.divisor_guard);
};
const addDivisor = () => {
  if (!state.dataInfoForm.divisor_guard?.length)
    state.dataInfoForm.divisor_guard = [];
  state.dataInfoForm.divisor_guard.push("");
  console.log("当前除数列表", state.dataInfoForm.divisor_guard);
};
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
  state.curModule = klona(props.curModule) as any;
  if (store.curModule && store.curModule.module) {
    console.log("FormulaEditor监听模块值变化", state.curModule);
    state.fieldList = AccountHelper.getIsTableGroupFieldData(
      store.curModule.module
    );
    handleAlgorithmChange(state.functionForm.type);
    state.filterUnitList = state.fieldList.filter(i => {
      return i.type !== "dtFloat" && i.type !== "dtInteger";
    });
  }
});
function initEditor() {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  if (props.curEditor?.name === "foot_calculation_formula_value") {
    state.displayTypes = types.filter(e => e.value !== "StatisticField");
    state.dataInfo = klona(props.info?.view) as FieldViewPropertiesDto;
    AccountHelper.handleDefectField(
      state.dataInfo,
      FieldViewPropertiesDto.create()
    );
    state.selectType =
      state.dataInfo.foot_calculation_formula_class_name || "None";
    const dto = FieldViewPropertiesDto.create();
    AccountHelper.handleDefectField(state.dataInfo, dto);
  } else {
    state.displayTypes = types;
    state.dataInfo = klona(props.info?.data) as DataPropertiesDto;
    state.selectType = state.dataInfo.formula_class_name || "None";
    const dto = DataPropertiesDto.create();
    AccountHelper.handleDefectField(state.dataInfo, dto);
  }
  initDataInfoForm();
  handleFormLabel();
  console.log("formula表达式编辑器监听值触发", props.info);
}
function handleFormLabel() {
  setTimeout(() => {
    if (props.IsVirtualField || state.selectType !== "None") {
      // 遍历所有的label元素
      state.dataConditionsLabels = document.getElementsByTagName("label");
      for (let i = 0; i < state.dataConditionsLabels.length; i++) {
        if (
          state.dataConditionsLabels[i].getAttribute("for") ===
          "data_conditions"
        ) {
          state.dataConditionsLabels[i].style.width = "100%";
        }
      }
    }
    conditionsRef.value = document.getElementById("conditionsRef");
  }, 10);
}
/** 根据源数据解析info-form */
function initDataInfoForm() {
  if (props.IsVirtualField) {
    state.dataInfoForm.definition = state.dataInfo.definition;
  } else {
    if (props.curEditor?.name === "foot_calculation_formula_value") {
      const splitArr =
        state.dataInfo.foot_calculation_formula?.formula?.split("([");
      if (splitArr) {
        if (
          state.dataInfo.foot_calculation_formula_class_name === "CalcField"
        ) {
          state.dataInfoForm.type = splitArr?.[0];
        }
        state.dataInfoForm.formula =
          state.dataInfo.foot_calculation_formula?.formula;
        state.dataInfoForm.conditions =
          state.dataInfo.foot_calculation_formula?.conditions;
      }
    } else {
      const splitArr = state.dataInfo.formula?.formula?.split("([");
      if (splitArr) {
        if (state.dataInfo.formula_class_name === "CalcField") {
          state.dataInfoForm.type = splitArr?.[0];
        } else if (state.dataInfo.formula_class_name === "StatisticField") {
          state.dataInfoForm.type = splitArr?.[0];
          state.dataInfoForm.field = splitArr?.[1].split("])")?.[0];
        }
        state.dataInfoForm.formula = state.dataInfo.formula?.formula;
        state.dataInfoForm.conditions = state.dataInfo.formula?.conditions;
        state.dataInfoForm.divisor_guard =
          state.dataInfo.formula?.divisor_guard || [];
      }
    }
  }
  state.specifyModules = state.dataInfoForm.field
    ? [state.dataInfoForm.field]
    : [];
}
function onRadioChange(e: Event) {
  if (props.curEditor?.name === "foot_calculation_formula_value") {
    state.dataInfo.foot_calculation_formula_class_name = state.selectType;
  } else {
    state.dataInfo.formula_class_name = state.selectType;
  }
  if (state.selectType === "StatisticField") {
    state.dataInfoForm.type = "Sum";
  }
  handleFormLabel();
}
function openSelectModal(type: string) {
  if (type === "function") {
    state.openFunctionModal = true;
    state.functionForm = {
      type: "Sum",
      field: null,
      unit: null
    };
  } else {
    state.curFieldType = type;
    if (type === "data_type") {
      state.rootNodeType = ["space"];
    }
    if (state.selectType === "StatisticField") {
      if (["Sum", "Average"].includes(state.dataInfoForm.type || "")) {
        state.allowDataType = ["dtFloat", "dtInteger"];
      } else if (["Min", "Max"].includes(state.dataInfoForm.type || "")) {
        state.allowDataType = [
          "dtDateTime",
          "dtInteger",
          "dtFloat",
          "dtTimeStamp"
        ];
      } else {
        state.allowDataType = [
          "dtString",
          "dtDateTime",
          "dtInteger",
          "dtFloat",
          "dtTimeStamp",
          "dtBoolean",
          "dtMemo",
          "dtImage",
          "dtUrl",
          "dtBinary",
          "dtTimeStamp"
        ];
      }
    }
    state.isShowModal = true;
  }
}
function insertConditions(item: string) {
  AccountHelper.insertAtCursor(conditionsRef.value, item);
  state.dataInfoForm.formula = conditionsRef.value.value;
}
function onValueChange(e: any) {
  state.dataInfoForm.conditions = e;
}
function onInsertValueChange(value: string, field: string) {
  if (field === "dynamic") {
    state.dataInfoForm.conditions = value;
  }
}
function onSaveField(params: FieldTreeSelectDto) {
  //console.log('接收选中项', params);
  state.curFieldTreeNode = params;
  if (props.IsVirtualField) {
    AccountHelper.insertAtCursor(
      conditionsRef.value,
      AccountHelper.createSplitFieldByPoint(params)
    );
    state.dataInfoForm.definition = conditionsRef.value.value;
  } else {
    if (state.selectType === "CalcField") {
      AccountHelper.insertAtCursor(
        conditionsRef.value,
        AccountHelper.createSplitFieldByPoint(params)
      );
      state.dataInfoForm.formula = conditionsRef.value.value;
    } else {
      state.dataInfoForm.field = AccountHelper.createSplitFieldByPoint(
        params,
        true
      );
      state.specifyModules = [state.dataInfoForm.field];
    }
  }
}
/**************   插入函数配置    ************* */
function handleAlgorithmChange(value: string) {
  if (["LUSum", "RUSum", "Sum"].indexOf(value) > -1) {
    state.filterFieldList = state.fieldList.filter(i => {
      return i.type === "dtFloat" || i.type === "dtInteger";
    });
  } else state.filterFieldList = state.fieldList;
}
function handleFunction() {
  functionFormRef.value.validate().then(() => {
    let calcValue = null;
    if (["LUSum", "RUSum"].includes(state.functionForm.type)) {
      calcValue = `${state.functionForm.type}([${state.functionForm.field}],[${state.functionForm.unit}])`;
    } else {
      calcValue = `${state.functionForm.type}([${state.functionForm.field}])`;
    }
    AccountHelper.insertAtCursor(conditionsRef.value, calcValue);
    state.dataInfoForm.formula = conditionsRef.value.value;
    state.openFunctionModal = false;
  });
}
function goBackOnly() {
  state.closeByButton = true;
  emits(
    "onCloseEditor",
    props.curEditor?.name === "foot_calculation_formula_value"
      ? props.info?.view
      : props.info?.data,
    true
  );
}
function goBackSave() {
  state.closeByButton = true;
  checkDataError();
}
function checkDataError() {
  const specialFields = AccountHelper.findSpecialSplitByPointFields(
    projectInfo.value
  );
  state.errFields = [];
  if (props.IsVirtualField) {
    state.dataInfo.definition = state.dataInfoForm.definition;
  } else {
    // if (!state.dataInfoForm.formula) return;
    if (state.selectType !== "None") {
      if (state.selectType === "CalcField") {
        if (state.dataInfoForm.formula === "") {
          message.error("属性不能为空！");
          return;
        }
        const matchList = AccountHelper.extractStrDataVerify(
          state.dataInfoForm.formula,
          specialFields,
          false,
          true
        );
        const unMatchList: string[] = [];
        console.log("提取出的字段列表", matchList);
        matchList.forEach(str => {
          if (state.curModule?.module?.name !== str.split(".")[0]) {
            unMatchList.push(str);
          }
        });
        if (unMatchList.length) {
          const msg = unMatchList.map(e => "【" + e + "】");
          message.error(
            `条件中有不存在该模块下的数据字段${msg.toLocaleString()}，请检查后提交！`,
            5
          );
          return;
        }
        if (
          AccountHelper.hasErrDataCheck(
            state.dataInfoForm.formula,
            specialFields
          )
        )
          return;
        if (props.curEditor?.name === "foot_calculation_formula_value") {
          state.dataInfo.foot_calculation_formula_value =
            state.dataInfo.foot_calculation_formula!.formula =
              state.dataInfoForm.formula;
          state.dataInfo.foot_calculation_formula!.conditions = "";
        } else {
          state.dataInfo.formula!.formula = state.dataInfoForm.formula;
          state.dataInfo.formula!.conditions = "";
          state.dataInfo.formula!.divisor_guard =
            state.dataInfoForm.divisor_guard;
        }
      } else if (state.selectType === "StatisticField") {
        if (state.dataInfoForm.field === "") {
          message.error("字段不能为空！");
          return;
        }
        state.errFields = AccountHelper.extractStrDataVerify(
          state.dataInfoForm.field,
          specialFields
        );
        if (state.errFields.length) {
          message.error(
            `字段【${state.errFields.toLocaleString()}】不存在，请检查后提交！`,
            5
          );
          return;
        }
        const tempArr: string[] = AccountHelper.extractAtBracketContent(
          state.dataInfoForm.conditions
        );
        const errorArr: string[] = [];
        const matchList = AccountHelper.extractStrDataVerify(
          state.dataInfoForm.conditions,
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
            const temp2 = state.dataInfoForm.field?.split(".");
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
            state.dataInfoForm.conditions,
            specialFields
          )
        )
          return;
        if (props.curEditor?.name === "foot_calculation_formula_value") {
          state.dataInfo.foot_calculation_formula!.formula = `${state.dataInfoForm.type}([${state.dataInfoForm.field}])`;
          state.dataInfo.foot_calculation_formula!.conditions =
            state.dataInfoForm.conditions;
        } else {
          state.dataInfo.formula!.formula = `${state.dataInfoForm.type}([${state.dataInfoForm.field}])`;
          state.dataInfo.formula!.conditions = state.dataInfoForm.conditions;
          state.dataInfo.formula!.divisor_guard =
            state.dataInfoForm.divisor_guard;
        }
      }
    } else {
      if (props.curEditor?.name === "foot_calculation_formula_value") {
        state.dataInfo.foot_calculation_formula =
          state.dataInfo.foot_calculation_formula_value = null;
      } else {
        state.dataInfo.formula = state.dataInfo.formula_value = null;
      }
    }
  }
  emits("onCloseEditor", state.dataInfo);
}
onBeforeUnmount(() => {
  // console.log('formula编辑器页面销毁前', state.dataInfoForm, props.info?.data);
  // if (!state.closeByButton) {
  //   let changeData: any = [];
  //   AccountHelper.checkTwoObjDataSame(
  //     state.dataInfo,
  //     props.info?.data,
  //     changeData
  //   );
  //   console.log('检查对象重复结果', changeData);
  //   if (!changeData.length) return;
  //   Modal.confirm({
  //     title: '您已修改数据！！',
  //     content: `是否保存【${props.info.name}】公式数据？`,
  //     onOk: () => {
  //       console.log('待保存数据', state.dataInfo, state.curModule);
  //       checkDataError();
  //       store.storeCardInfoData(
  //         'formula',
  //         state.dataInfo,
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
  state.dataConditionsLabels = [];
  state.projectInfo = null;
  conditionsRef.value = null;
  console.log("formula编辑器销毁");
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
.dynamic-delete-button {
  cursor: pointer;
  position: relative;
  top: 4px;
  font-size: 24px;
  color: #999;
  transition: all 0.3s;
}
.dynamic-delete-button:hover {
  color: #777;
}
.dynamic-delete-button[disabled] {
  cursor: not-allowed;
  opacity: 0.5;
}
</style>
