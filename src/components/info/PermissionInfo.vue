<template>
  <div>
    <InfoCard :info="state.formGroup" :contentStyle="{ height: cardHeight }">
      <CompactForm
        :infoType="'permission'"
        :formArray="state.formArray"
        :formGroup="state.formGroup?.item"
        :belongToList="belongToList"
        :displayCollapsePanel="state.activeCollapseKey"
        @valueChange="onFormValueChange"
      ></CompactForm>
    </InfoCard>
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
  onUnmounted,
  watch,
  computed
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { PermissionInfoFormArray } from '@/model/const/form';
import {
  AccountDto,
  BaseInfoDto,
  BasicFormItemDto
} from '@/model/account-model';
import { WithNil } from '@/model/basic-model';
import { klona } from 'klona';
import { merge } from 'lodash-es';

defineOptions({ name: 'PermissionInfo' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  formArray: {
    type: Object
  },
  belongToList: {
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
    default: ''
  }
});
const emits = defineEmits(['onUpdate']);

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  formArray: Record<string, BasicFormItemDto[][]>;
  formGroup: WithNil<BaseInfoDto>;
  activeCollapseKey: string[];
}>({
  projectInfo: null,
  formArray: klona(PermissionInfoFormArray),
  formGroup: null,
  activeCollapseKey: ['Base']
});
const timer = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  //console.log('onMounted')
});
watch(
  () => props.info,
  (currentValue: any, prevValue: any) => {
    // state.projectInfo = klona(store.accountList[store.accountIndex]);
    state.formGroup = currentValue as BaseInfoDto;
    if (
      !state.formGroup.item.languages ||
      !Object.keys(state.formGroup.item.languages).length
    ) {
      state.formGroup.item.languages = {};
      store.curLanguages.forEach((e: string) => {
        if (!state.formGroup || !state.formGroup.item) return;
        if (e === '$00000804') {
          state.formGroup.item.languages[e] = state.formGroup.item.name;
        } else {
          state.formGroup.item.languages[e] = '';
        }
      });
    }
  },
  {
    immediate: true
  }
);
watch(
  () => props.batchSelectDatas,
  (currentValue, prevValue) => {
    if (currentValue) {
      // state.projectInfo = klona(store.accountList[store.accountIndex]);
      state.formArray = props.formArray || klona(PermissionInfoFormArray);
      state.formArray = { ...state.formArray };
      console.log('监听到batchSelectDatas动态变化', state.formArray);
    }
  }
);
watchEffect(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  // state.formArray = props.formArray || klona(PermissionInfoFormArray);
});
function onFormValueChange(data: BaseInfoDto, changeProps: any) {
  console.log('校验后表单数据', data);
  debounceSave(data, 0, changeProps);
}
const debounceSave = (formValue: any, delay: number, changeProps: any) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    if (!projectInfo.value) return;
    let selectedDatas: BaseInfoDto[] = [];
    if (props.isBatchSelect) {
      selectedDatas = klona(props.batchSelectDatas) as BaseInfoDto[];
      selectedDatas.forEach((e: any) => {
        Object.entries(changeProps).forEach(([key, value]) => {
          if (key === 'base') {
            // Object.assign(e, value);
            merge(e, value);
          }
        });
        projectInfo.value.permissions[e?.index] = klona(e);
      });
      console.log('批量修改属性后', selectedDatas);
    } else {
      projectInfo.value.permissions[state.formGroup?.index] = klona(formValue);
    }
    store.setAccountList('set', projectInfo.value);
    emits('onUpdate', formValue, selectedDatas);
  }, delay);
};
onUnmounted(() => {
  clearTimeout(timer.value);
  // 清空所有大对象引用，帮助GC快速回收
  state.formGroup = null;
  state.formArray = toRaw(PermissionInfoFormArray);
  state.projectInfo = null;
});
</script>
<style scoped lang="less"></style>
