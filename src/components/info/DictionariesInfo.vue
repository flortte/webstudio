<template>
  <div style="height: 100%">
    <InfoCard :info="info.item" :contentStyle="{ height: cardHeight }">
      <CompactForm
        :infoType="'group'"
        :formArray="formState.formArray"
        :formGroup="formState.formGroup"
        :displayCollapsePanel="state.activeCollapseKey"
        :belongToList="belongToList"
        @syncNameChange="syncNameChange"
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
  computed,
  toRaw,
  onUnmounted,
  watch
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import {
  AccountDto,
  BaseInfoDto,
  DictionariesInfoDto
} from '@/model/account-model';
import { DictionariesInfoDtoFormArray } from '@/model/const/form';
import { AccountHelper } from '@/utils/account-helper';
import { WithNil } from '@/model/basic-model';
import { klona } from 'klona';
import { merge } from 'lodash-es';
import { message } from 'ant-design-vue';

defineOptions({ name: 'DictionariesInfo' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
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
    default: ''
  }
});
const emits = defineEmits(['onUpdate']);

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  isShowImageEditor: boolean;
  activeCollapseKey: string[];
}>({
  projectInfo: null,
  isShowImageEditor: false,
  activeCollapseKey: ['Base', 'EditProperties']
});
const formState = reactive<{
  formGroup: DictionariesInfoDto;
  formArray: any;
}>({
  formGroup: DictionariesInfoDto.create(),
  formArray: DictionariesInfoDtoFormArray
});

const timer = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  //console.log('onMounted')'
});
watch(
  () => props.formArray,
  (currentValue, prevValue) => {
    if (currentValue) {
      console.log('监听到formArray动态变化', currentValue);
      formState.formArray = currentValue;
    }
  }
);
watch(
  () => props.info,
  (currentValue, prevValue) => {
    console.log('watch监听DictionariesInfo的props.info变化', currentValue);
    if (currentValue && currentValue.item) {
      // state.projectInfo = klona(store.accountList[store.accountIndex]);
      if (
        currentValue &&
        currentValue?.item?.rid !== formState.formGroup?.rid
      ) {
        formState.formGroup = currentValue.item;
      }
      formState.formArray =
        props.formArray || toRaw(DictionariesInfoDtoFormArray);
      formState.formArray = { ...formState.formArray };
      const dto = DictionariesInfoDto.create();
      AccountHelper.handleDefectField(formState.formGroup, dto);
      if (
        !formState.formGroup.languages ||
        !Object.keys(formState.formGroup.languages).length
      ) {
        formState.formGroup.languages = {};
        store.curLanguages.forEach((e: string) => {
          if (e === '$00000804') {
            formState.formGroup.languages[e] = formState.formGroup.name;
          } else {
            formState.formGroup.languages[e] = '';
          }
        });
      }
    }
  },
  {
    immediate: true
  }
);
watchEffect(() => {
  console.log('DictionariesInfo值监听触发', formState.formGroup);
});

function onFormValueChange(data: DictionariesInfoDto, changeProps: any) {
  console.log('校验后表单数据', data);
  debounceSave(data, 0, changeProps);
}
function syncNameChange(oldName: string) {
  console.log('同步修改', oldName, formState.formGroup.name);
  if (oldName === formState.formGroup.name) {
    message.warning('名称未修改，无需更新！');
    return;
  }
  setTimeout(() => {
    AccountHelper.handleFillNameChange(
      formState.formGroup,
      oldName,
      formState.formGroup.name,
      'Dictionary'
    );
  }, 100);
}
const debounceSave = (formValue: any, delay: number, changeProps?: any) => {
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
          } else {
            // Object.assign(e[key], value);
            merge(e[key], value);
          }
        });
        projectInfo.value.dictionaries[e.index] = klona(e);
      });
      console.log('批量修改属性后', selectedDatas);
    } else {
      projectInfo.value.dictionaries[props.info.index] = klona(formValue);
    }
    console.log(
      '字典信息触发保存',
      projectInfo.value.dictionaries[props.info.index]
    );
    store.setAccountList('set', projectInfo.value);
    emits('onUpdate', formValue, selectedDatas);
  }, delay);
};
onUnmounted(() => {
  clearTimeout(timer.value);
});
</script>
<style scoped lang="less"></style>
