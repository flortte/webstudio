<template>
  <div>
    <template v-if="type === 'custom-field'">
      <a-input-group compact style="display: flex; min-width: 180px">
        <template v-if="selectType === 'system'">
          <a-auto-complete
            style="width: 100%"
            v-model:value="dataValue"
            :options="sysOptions"
            placeholder="请选择"
            allow-clear
          />
        </template>
        <template v-else-if="selectType === 'workflow_state'">
          <a-auto-complete
            style="width: 100%"
            v-model:value="dataValue"
            :options="workflowStateOptions"
            placeholder="请选择"
            allow-clear
          />
        </template>
        <template v-else>
          <a-input
            v-model:value="dataValue"
            placeholder="请输入"
            allow-clear
          ></a-input>
        </template>
        <a-button
          v-show="selectType !== 'workflow_state'"
          @click="openSelectModal()"
        >
          <template #icon><EllipsisOutlined /></template>
        </a-button>
      </a-input-group>
    </template>
    <template v-else-if="type === 'number'">
      <a-input-group compact style="display: flex">
        <a-input-number
          style="width: 100%"
          v-model:value="dataValue"
          :min="0"
          placeholder="请输入"
        />
        <a-button @click="openSelectModal()">
          <template #icon><EllipsisOutlined /></template>
        </a-button>
      </a-input-group>
    </template>
    <template v-else-if="type === 'boolean'">
      <a-switch v-model:checked="dataValue" />
    </template>
    <template v-else-if="type === 'date-picker'">
      <a-input-group compact style="display: flex; min-width: 180px">
        <template v-if="!state.isShowDatePicker">
          <a-auto-complete
            style="width: 100%"
            v-model:value="dataValue"
            :options="sysOptions"
            placeholder="请选择"
            allow-clear
          />
          <a-button @click="openSelectModal()">
            <template #icon><EllipsisOutlined /></template>
          </a-button>
          <!-- <a-select
            style="width: 100%"
            v-model:value="dataValue"
            placeholder="选择系统日期"
            allow-clear
          >
            <a-select-option
              v-for="data in sysData"
              :key="data"
              :value="data"
              >{{ data }}</a-select-option
            >
          </a-select> -->
        </template>
        <template v-else>
          <a-date-picker
            style="width: 100%"
            :show-time="dataType === 'ckDateTime'"
            placeholder="请选择"
            :locale="getAntdLocale"
            @change="onDateChange"
          />
        </template>
        <a-button
          title="切换日期选择"
          @click="state.isShowDatePicker = !state.isShowDatePicker"
          v-if="selectType === 'system'"
        >
          <template #icon
            ><SwapOutlined :style="{ fontSize: '12px' }"
          /></template>
        </a-button>
      </a-input-group>
    </template>
    <template v-else>
      <a-input
        v-model:value="dataValue"
        placeholder="请输入"
        allow-clear
      ></a-input>
    </template>
    <FieldTree
      :isShowModal="state.isShowFieldTreeModal"
      :specifyModules="state.specifyModules"
      :allowDataType="state.allowDataType"
      :rootNodeType="state.rootNodeType"
      :params="state.curFieldTreeNode"
      :curModule="curModule"
      :canSelectTable="true"
      @onSave="onSaveField"
      @onCloseModal="state.isShowFieldTreeModal = false"
    ></FieldTree>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, toRefs, onMounted, watchEffect, computed } from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal } from 'ant-design-vue';
import {
  EllipsisOutlined,
  DownOutlined,
  SwapOutlined
} from '@ant-design/icons-vue';
import { WithNil } from '@/model/basic-model';
import { RootTreeNodeType } from '@/model/const/tree';
import { FieldTreeSelectDto } from '@/model/account-model';
import { AccountHelper } from '@/utils/account-helper';
import { Dayjs } from 'dayjs';
import { useLocale } from '@/locales/useLocale';
import { SysOptions } from '@/model/const/sys_tree';

defineOptions({ name: 'FormField' });

const props = defineProps({
  type: String,
  dataType: String,
  curModule: Object,
  selectType: String
});
const dataValue = defineModel('dataValue');

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const state = reactive<{
  isShowFieldTreeModal: boolean;
  allowDataType: WithNil<string[]>;
  specifyModules: string[];
  rootNodeType: RootTreeNodeType[];
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
  isShowDatePicker: boolean;
}>({
  isShowFieldTreeModal: false,
  allowDataType: null,
  specifyModules: [],
  rootNodeType: ['dictionaries', 'space', 'system'],
  curFieldTreeNode: null,
  isShowDatePicker: false
});
const { getAntdLocale } = useLocale();
const sysOptions = SysOptions;
const workflowStateOptions = [
  { value: '审批通过', label: '审批通过' },
  { value: '审批中', label: '审批中' },
  { value: '待审批', label: '待审批' }
];

onMounted(() => {
  console.log('FormField初始化', props);
});
watchEffect(() => {});
const onDateChange = (value: Dayjs, dateString: string) => {
  dataValue.value = dateString;
  console.log(dataValue.value);
};
function openSelectModal() {
  state.allowDataType = null;
  state.isShowFieldTreeModal = true;
  if (props.curModule && props.curModule.module) {
    state.specifyModules = [props.curModule.module.name];
  }
}
function onSaveField(params: FieldTreeSelectDto) {
  dataValue.value = AccountHelper.createSplitFieldByPoint(params, true);
}
</script>
<style scoped lang="less"></style>
