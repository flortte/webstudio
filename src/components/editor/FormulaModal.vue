<template>
  <div v-if="state.isShowModal">
    <a-modal
      ref="modalRef"
      width="50vw"
      title="计算公式配置"
      v-model:open="state.isShowModal"
      :destroy-on-close="true"
      :wrap-style="{ overflow: 'hidden' }"
      :okButtonProps="{
        disabled: !state.formulaData
      }"
      @ok="handleOk"
      @cancel="handleCancel"
    >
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
              v-for="item in operatorList"
              :key="item"
              @click="insertConditions(item)"
              >{{ item }}</a-button
            >
          </a-button-group>
          <a-button-group size="small">
            <a-tooltip title="插入字段">
              <a-button
                size="small"
                :style="{
                  backgroundColor: 'transparent',
                  borderColor: token.colorBorder,
                  color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                  fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
                }"
                class="special-button"
                @click="openSelectModal('is_table')"
                ><CustomIcon :name="'ios-code-working'" size="18"></CustomIcon
              ></a-button>
            </a-tooltip>
            <a-tooltip title="插入函数">
              <a-button
                size="small"
                :style="{
                  backgroundColor: 'transparent',
                  borderColor: token.colorBorder,
                  color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                  fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
                }"
                class="special-button"
                @click="openSelectModal('function')"
                ><CustomIcon :name="'iosinfiniteoutline'" size="18"></CustomIcon
              ></a-button>
            </a-tooltip>
          </a-button-group>
        </div>
      </div>
      <a-textarea
        class="m-t-6"
        id="conditionsRef"
        v-model:value="state.formulaData"
        placeholder="输入计算公式"
        :rows="4"
        allow-clear
      />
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
          <a-select v-model:value="state.functionForm.field">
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
          <a-select v-model:value="state.functionForm.unit">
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
      v-if="state.isShowFieldModal"
      :isShowModal="state.isShowFieldModal"
      :type="state.curFieldType"
      :rootNodeType="['space']"
      :specifyModules="state.specifyModules"
      :specifyConcatCurrent="true"
      :params="state.curFieldTreeNode"
      @onSave="onSaveField"
      @onCloseModal="state.isShowFieldModal = false"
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
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal, theme } from 'ant-design-vue';
import { SearchOutlined } from '@ant-design/icons-vue';
import { WithNil } from '@/model/basic-model';
import {
  BaseInfoDto,
  OperatorTypeData,
  StatisticTypeData,
  AlgorithmTypeData,
  ModuleInfoDto,
  FieldTreeSelectDto,
  AccountDto
} from '@/model/account-model';
import { AccountHelper } from '@/utils/account-helper';
import { useAppStore } from '@/store/modules/app';
import { klona } from 'klona';
import { FieldDataTypeDto } from '@/model/properties-model';

defineOptions({ name: 'FormulaModal' });

const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();
const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const props = defineProps({
  isShowModal: {
    type: Boolean,
    default: false
  },
  dataValue: String,
  params: Object
});
const emits = defineEmits(['onCloseModal', 'onSave']);

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  isShowModal: boolean;
  isShowFieldModal: boolean;
  curModule: WithNil<ModuleInfoDto>;
  formulaData: WithNil<string>;
  curFieldType: string;
  specifyModules: string[];
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
  paramsList: string[];
  openFunctionModal: boolean;
  functionForm: any;
  fieldList: FieldDataTypeDto[];
  filterFieldList: FieldDataTypeDto[];
  filterUnitList: FieldDataTypeDto[];
}>({
  projectInfo: null,
  isShowModal: false,
  isShowFieldModal: false,
  curModule: null,
  formulaData: null,
  curFieldType: '',
  specifyModules: [],
  curFieldTreeNode: null,
  paramsList: [],
  openFunctionModal: false,
  functionForm: {
    type: 'Sum',
    field: null,
    unit: null
  },
  fieldList: [],
  filterFieldList: [],
  filterUnitList: []
});
const conditionsRef = ref();
const functionFormRef = ref();

const operatorList = OperatorTypeData;
const algorithmList = AlgorithmTypeData;
const statisticTypeList = StatisticTypeData;
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  conditionsRef.value = document.getElementById('conditionsRef');
});
watch(
  () => props.isShowModal,
  (currentValue, prevValue) => {
    console.log('watch监听props.isShowModal变化', currentValue, prevValue);
    if (currentValue !== null) {
      state.isShowModal = currentValue;
      if (props.dataValue) {
        state.formulaData = props.dataValue;
      }
    }
    // if (state.isShowModal) {
    //   state.curFieldTreeNode = props.params as FieldTreeSelectDto;
    // }
  },
  {
    immediate: true
  }
);
watchEffect(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  if (store.curModule && store.curModule.module) {
    state.curModule = klona(store.curModule.module);
    state.specifyModules = [state.curModule.rid];
    state.fieldList = AccountHelper.getIsTableGroupFieldData(state.curModule);
    handleAlgorithmChange(state.functionForm.type);
    state.filterUnitList = state.fieldList.filter(i => {
      return i.type !== 'dtFloat' && i.type !== 'dtInteger';
    });
  }
  setTimeout(() => {
    AccountHelper.dragModalTitleListener();
  }, 100);
});
function insertConditions(item: string) {
  AccountHelper.insertAtCursor(conditionsRef.value, item);
  state.formulaData = conditionsRef.value.value;
}
function openSelectModal(type: string) {
  if (type === 'function') {
    state.openFunctionModal = true;
    state.functionForm = {
      type: 'Sum',
      field: null,
      unit: null
    };
  } else {
    state.curFieldType = type;
    state.isShowFieldModal = true;
  }
}
function onSaveField(params: FieldTreeSelectDto) {
  // console.log('接收选中项', params);
  state.curFieldTreeNode = params;
  const fieldFullName = AccountHelper.createSplitFieldByPoint(params);
  AccountHelper.insertAtCursor(conditionsRef.value, fieldFullName);
  if (
    !state.paramsList.find(
      e => e === fieldFullName.slice(1, fieldFullName.length - 1)
    )
  ) {
    state.paramsList.push(fieldFullName.slice(1, fieldFullName.length - 1));
  }
  state.formulaData = conditionsRef.value.value;
  state.isShowFieldModal = false;
}
/**************   插入函数配置    ************* */
function handleAlgorithmChange(value: string) {
  if (['LUSum', 'RUSum', 'Sum'].indexOf(value) > -1) {
    state.filterFieldList = state.fieldList.filter(i => {
      return i.type === 'dtFloat' || i.type === 'dtInteger';
    });
  } else state.filterFieldList = state.fieldList;
}
function handleFunction() {
  functionFormRef.value.validate().then(() => {
    let calcValue = null;
    if (['LUSum', 'RUSum'].includes(state.functionForm.type)) {
      calcValue = `${state.functionForm.type}([${state.functionForm.field}],[${state.functionForm.unit}])`;
    } else {
      calcValue = `${state.functionForm.type}([${state.functionForm.field}])`;
    }
    AccountHelper.insertAtCursor(conditionsRef.value, calcValue);
    state.formulaData = conditionsRef.value.value;
    state.openFunctionModal = false;
  });
}
function handleOk() {
  const specialFields = AccountHelper.findSpecialSplitByPointFields(
    projectInfo.value
  );
  if (AccountHelper.hasErrDataCheck(state.formulaData, specialFields)) return;
  emits('onSave', {
    data: state.formulaData,
    params: state.curFieldTreeNode,
    paramsList: state.paramsList
  });
  console.log('使用字段', state.paramsList);
  handleCancel();
}
function handleCancel() {
  emits('onCloseModal');
}
</script>
<style scoped lang="less">
:deep(.ant-btn) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
}
</style>
