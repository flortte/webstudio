<template>
  <div style="height: 100%">
    <InfoCard :info="info.item" :contentStyle="{ height: cardHeight }">
      <CompactForm
        :infoType="'catalog'"
        :formArray="formState.formArray"
        :formGroup="formState.formGroup"
        :displayCollapsePanel="['Base']"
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
  onUnmounted
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal } from 'ant-design-vue';
import { SearchOutlined } from '@ant-design/icons-vue';
import { WithNil } from '@/model/basic-model';
import { AccountDto } from '@/model/account-model';
import { klona } from 'klona';
import { ProjectInfoFormArray } from '@/model/const/form';

defineOptions({ name: 'ProjectInfo' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  cardHeight: {
    type: String,
    default: ''
  }
});
const emits = defineEmits(['onUpdate']);

const formState = reactive<{
  formGroup: AccountDto;
  formArray: any;
}>({
  formGroup: AccountDto.create(),
  formArray: klona(ProjectInfoFormArray)
});
const timer = ref();

onMounted(() => {
  //console.log('onMounted')
});
watchEffect(() => {
  formState.formGroup = props.info.item;
  if (!formState.formGroup?.save_mode) {
    formState.formGroup.save_mode = 'save';
  }
});
function onFormValueChange(data: AccountDto, changeProps: any) {
  console.log('校验后表单数据', data, changeProps, props);
  debounceSave(data, 0, changeProps);
}

const debounceSave = (formValue: any, delay: number, changeProps?: any) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    if (!formValue) return;
    if (formValue.save_mode === 'download') {
      formValue.save_url = '';
    }
    store.setAccountList('set', toRaw(formValue));
    console.log('字典信息触发保存', formValue);
    emits('onUpdate', formValue);
  }, delay);
};
onUnmounted(() => {
  clearTimeout(timer.value);
  // 清空所有大对象引用，帮助GC快速回收
  formState.formGroup = null;
});
</script>
<style scoped lang="less"></style>
