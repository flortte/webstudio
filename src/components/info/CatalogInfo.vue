<template>
  <div style="height: 100%">
    <InfoCard :info="info.item">
      <CompactForm
        :infoType="'catalog'"
        :formArray="formState.formArray"
        :formGroup="formState.formGroup"
        :displayCollapsePanel="state.activeCollapseKey"
        :belongToList="belongToList"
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
  watch,
  toRaw,
  onUnmounted
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { AccountDto, BaseInfoDto, CatalogInfoDto } from '@/model/account-model';
import { AccountHelper } from '@/utils/account-helper';
import { WithNil } from '@/model/basic-model';
import { merge } from 'lodash-es';
import { CatalogInfoFormArray } from '@/model/const/form';
import { klona } from 'klona';

defineOptions({ name: 'CatalogInfo' });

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
  }
});
const emits = defineEmits(['onUpdate']);

const editCatalogFormRef = ref();

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  activeCollapseKey: string[];
}>({
  projectInfo: null,
  activeCollapseKey: ['Base', 'EditProperties']
});
const formState = reactive<{
  formGroup: CatalogInfoDto;
  formArray: any;
}>({
  formGroup: CatalogInfoDto.create(),
  formArray: toRaw(CatalogInfoFormArray)
});
const timer = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  console.log('onMounted监听CatalogInfo', formState.formArray);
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
  () => props.batchSelectDatas,
  (currentValue, prevValue) => {
    if (currentValue) {
      // state.projectInfo = cloneDeep(store.accountList[store.accountIndex]);
      formState.formArray = props.formArray || toRaw(CatalogInfoFormArray);
      formState.formArray = { ...formState.formArray };
      console.log('监听到batchSelectDatas动态变化', formState.formArray);
    }
  }
);
watch(
  () => props.info,
  (currentValue, prevValue) => {
    console.log('watch监听CatalogInfo的props.info变化', currentValue);
    if (currentValue && currentValue.item) {
      // state.projectInfo = klona(store.accountList[store.accountIndex]);
      if (
        currentValue &&
        currentValue?.item?.rid !== formState.formGroup?.rid
      ) {
        formState.formGroup = currentValue.item;
        formState.formArray = props.formArray || toRaw(CatalogInfoFormArray);
      }
      const dto = CatalogInfoDto.create();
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
function onFormValueChange(data: CatalogInfoDto, changeProps: any) {
  console.log('校验后表单数据', data, changeProps, props);
  debounceSave(data, 0, changeProps);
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
            console.log('检测赋值数据', e, key, value);
            // Object.assign(e, value);
            merge(e, value);
          } else {
            merge(e[key], value);
            // Object.assign(e[key], value);
          }
        });
        projectInfo.value.catalogs[e.index] = klona(e);
      });
      console.log('批量修改属性后', selectedDatas);
    } else {
      projectInfo.value.catalogs[props.info.index] = klona(formValue);
    }
    console.log(
      '字典信息触发保存',
      projectInfo.value.catalogs[props.info.index]
    );
    store.setAccountList('set', projectInfo.value);
    emits('onUpdate', formValue, selectedDatas);
  }, delay);
};
onUnmounted(() => {
  // 兜底清空未执行完的定时器
  clearTimeout(timer.value);
  // 清空所有大对象引用，帮助GC快速回收
  formState.formGroup = CatalogInfoDto.create();
  formState.formArray = toRaw(CatalogInfoFormArray);
  state.projectInfo = null;
  editCatalogFormRef.value = null;
});
</script>
<style scoped lang="less">
.translate_icon {
  color: #5a5cd2;
  cursor: pointer;
  margin: 4px 0 0 10px;
}
.custom-icon {
  cursor: pointer;
  margin: 0px 5px;
}
.language-input {
  border-color: #348ded;
}
</style>
