<template>
  <div id="insert-modal">
    <div style="width: 100%" class="flex-between m-t-5 m-b-5">
      <div>条件</div>
      <div class="flex">
        <slot name="btnGroup"> </slot>
        <a-button-group size="small">
          <a-button
            title="插入字段"
            size="small"
            v-if="insertFieldsVisible"
            :style="{
              backgroundColor: 'transparent',
              borderColor: token.colorBorder,
              color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
              fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
            }"
            class="special-button"
            @click="openSelectModal(type)"
            ><CustomIcon :name="'ios-code-working'" size="18"></CustomIcon
          ></a-button>
          <a-dropdown @openChange="onOpenChange">
            <slot>
              <a-button
                title="插入字符串参数"
                size="small"
                :style="{
                  backgroundColor: 'transparent',
                  borderColor: token.colorBorder,
                  color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                  fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
                }"
                class="special-button"
                ><CustomIcon :name="'iosatoutline'" size="16"></CustomIcon
              ></a-button>
            </slot>
            <template #overlay>
              <a-menu @click="handleConditionsClick">
                <div v-for="(item, i) in state.conditionsData" :key="item">
                  <a-menu-item :key="item">{{ item }}</a-menu-item>
                </div>
              </a-menu>
            </template>
          </a-dropdown>
          <a-button
            title="插入非字符串参数"
            size="small"
            v-if="insertHashVisible"
            :style="{
              backgroundColor: 'transparent',
              borderColor: token.colorBorder,
              color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
              fill: app.darkMode === 'light' ? 'rgb(0 0 0 / 53%)' : '#ffffff'
            }"
            class="special-button"
            @click="openSelectModal('hash-conditions')"
            ><CustomIcon :name="'jinghao'" size="16"></CustomIcon
          ></a-button>
          <a-dropdown v-if="insertFunctionsVisible">
            <a-button
              title="插入函数"
              size="small"
              :style="{
                backgroundColor: 'transparent',
                borderColor: token.colorBorder,
                color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
              }"
              class="special-button"
              ><CustomIcon :name="'iosinfiniteoutline'" size="18"></CustomIcon
            ></a-button>
            <template #overlay>
              <a-menu @click="handleFunctionClick">
                <div v-for="f in functionTypes" :key="f">
                  <a-menu-item :key="f">{{ f }}</a-menu-item>
                </div>
              </a-menu>
            </template>
          </a-dropdown>

          <slot name="rightBtn"> </slot>
        </a-button-group>
      </div>
    </div>
    <a-textarea
      :id="textareaRef"
      v-model:value="state.inputValue"
      placeholder="请输入..."
      :rows="isFullscreen ? 8 : 4"
      allow-clear
      @change="onValueChange"
    />
    <FieldTree
      :isShowModal="state.isShowModal"
      :type="state.curFieldType"
      :allowDataType="allowDataType"
      :rootNodeType="state.rootNodeType"
      :specifyModules="specifyModules"
      :params="state.curFieldTreeNode"
      :curModule="curModule"
      @onSave="onSaveField"
      @onCloseModal="state.isShowModal = false"
    ></FieldTree>
    <!-- 插入函数 -->
    <a-modal
      ref="modalRef"
      width="40vw"
      v-model:open="state.openFunctionModal"
      :destroy-on-close="true"
      :wrap-style="{ overflow: 'hidden' }"
      :okButtonProps="{
        disabled: !state.functionForm.field
      }"
      @ok="handleFunction"
    >
      <template v-slot:title>
        <div style="display: flex; align-items: center">
          <CustomIcon
            class="m-r-5"
            :name="'ios-help-circle'"
            size="24"
          ></CustomIcon>
          请选择模块名
        </div>
      </template>
      <a-select
        style="width: 100%"
        v-model:value="state.functionForm.field"
        show-search
        :filter-option="filterModuleOption"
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
  onUnmounted
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal, theme } from 'ant-design-vue';
import { SearchOutlined } from '@ant-design/icons-vue';
import { EditorAtConditionOptions } from '@/model/const/form';
import { AccountHelper } from '@/utils/account-helper';
import { SelectItemDto, WithNil } from '@/model/basic-model';
import { RootTreeNodeType } from '@/model/const/tree';
import {
  AccountDto,
  FieldInfoDto,
  FieldTreeSelectDto
} from '@/model/account-model';
import { klona } from 'klona';
import { useAppStore } from '@/store/modules/app';

defineOptions({ name: 'InsertArgument' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const props = defineProps({
  value: {
    type: String,
    default: ''
  },
  textareaRef: {
    type: String,
    default: 'insertConditionsRef'
  },
  insertFieldsVisible: {
    type: Boolean,
    default: true
  },
  // 插入函数可见
  insertFunctionsVisible: {
    type: Boolean,
    default: false
  },
  // 插入非字符串参数可见
  insertHashVisible: {
    type: Boolean,
    default: false
  },
  type: {
    type: String,
    default: ''
  },
  specifyModules: {
    type: Array<string>,
    default: []
  },
  hasSqlParams: {
    type: Boolean,
    default: false
  },
  allowDataType: null,
  curModule: {
    type: Object,
    default: {}
  },
  isFullscreen: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(['onInsertValueChange', 'onValueChange']);
const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  conditionsData: string[];
  curFieldType: string;
  isShowModal: boolean;
  rootNodeType: RootTreeNodeType[];
  // specifyModules: string[];
  textareaRef: any;
  // 插入函数
  openFunctionModal: boolean;
  functionForm: any;
  fieldList: SelectItemDto[];
  inputValue: WithNil<string>;
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
}>({
  projectInfo: null,
  conditionsData: klona(EditorAtConditionOptions),
  curFieldType: '',
  isShowModal: false,
  rootNodeType: ['dictionaries', 'space', 'system'],
  // specifyModules: [],
  textareaRef: null,
  // 插入函数
  openFunctionModal: false,
  functionForm: {
    type: null,
    field: null
  },
  fieldList: [],
  inputValue: null,
  curFieldTreeNode: null
});
const functionTypes = ['CheckPermission', 'CheckWorkflowState'];
const projectInfo = computed(() => store.accountList[store.accountIndex]);

const filterModuleOption = (input: string, option: any) => {
  // console.log("过滤数据", input, option);
  if (Array.isArray(option?.options)) return false;
  return option.value.indexOf(input) >= 0;
};

onMounted(() => {
  state.textareaRef = document.getElementById(props.textareaRef);
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  state.fieldList =
    projectInfo.value?.catalogs.map(e => {
      const dto = new SelectItemDto(e.name, e.rid, true, e);
      if (e.modules.length) {
        dto.children = e.modules.map(mo => new SelectItemDto(mo.name, mo.rid));
      } else {
        dto.children = [];
      }
      return dto;
    }) || [];
});
watchEffect(() => {
  const inputProps = toRefs(props);
  state.curFieldType = inputProps.type.value;
  state.inputValue = inputProps.value.value;
  console.log('条件内容', props);
});
function onOpenChange(open: boolean) {
  if (props.hasSqlParams && !state.conditionsData.includes('IFNULL')) {
    state.conditionsData.splice(3, 0, 'IFNULL');
  } else {
    state.conditionsData = klona(EditorAtConditionOptions);
  }
  let temp = state.conditionsData.toLocaleString();
  // const dto = props.specifyModules?.length
  //   ? props.specifyModules[0].split(".")
  //   : [];
  // const belongSys = SystemTreeDatas.children.find(e => e.title === dto[0]);
  if (props.curModule?.module?.name) {
    temp = temp.replace('其他', props.curModule?.module?.name);
  }
  state.conditionsData = temp.split(',');
}
function handleConditionsClick(item: any) {
  state.textareaRef = document.getElementById(props.textareaRef);
  if (!state.textareaRef) return;
  if (!item.key.startsWith('%') && item.key !== 'IFNULL') {
    openSelectModal('conditions');
  } else {
    let insertValue = item.key;
    if (item.key === 'IFNULL') {
      insertValue = "IFNULL(DATE_FORMAT(xx,'%Y-%m-%d'), '')";
    }
    AccountHelper.insertAtCursor(state.textareaRef, insertValue);
    state.inputValue = state.textareaRef.value;
    emits('onInsertValueChange', state.textareaRef.value);
  }
}
function handleFunctionClick(item: any) {
  state.functionForm.type = item.key;
  state.openFunctionModal = true;
}
function handleFunction() {
  const calcValue = `${state.functionForm.type}('${state.functionForm.field}')`;
  AccountHelper.insertAtCursor(state.textareaRef, calcValue);
  state.inputValue = state.textareaRef.value;
  state.openFunctionModal = false;
  emits('onInsertValueChange', state.textareaRef.value);
}
function openSelectModal(type: string) {
  state.curFieldType = type;
  if (type === 'dynamic') {
    if (!props.specifyModules?.length) {
      message.warning('请先选择字段！');
      return;
    }
  }
  state.isShowModal = true;
}
function onSaveField(params: FieldTreeSelectDto) {
  console.log('接收选中项', params);
  state.curFieldTreeNode = params;
  const concatConditions = () => {
    if (state.curFieldType === 'conditions' && props.type !== 'join-conditions')
      return '@';
    else if (state.curFieldType === 'hash-conditions') return '#';
    else return '';
  };
  AccountHelper.insertAtCursor(
    state.textareaRef,
    concatConditions() + AccountHelper.createSplitFieldByPoint(params)
  );
  state.inputValue = state.textareaRef.value;
  emits('onInsertValueChange', state.textareaRef.value);
}
function onValueChange(e: any) {
  emits('onValueChange', e.target.value);
}
onUnmounted(() => {
  state.textareaRef = null;
});
</script>
<style scoped lang="less"></style>
