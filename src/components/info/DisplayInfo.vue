<template>
  <div style="height: 100%">
    <InfoCard :info="info.item" :contentStyle="{ height: cardHeight }">
      <CompactForm
        :infoType="'display'"
        :displayCollapsePanel="['Base']"
        :needI18nTranslate="false"
        :formArray="state.formArray"
        :formGroup="state.formGroup"
      ></CompactForm>
    </InfoCard>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, toRefs, onMounted, watchEffect, computed } from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal } from 'ant-design-vue';
import { SearchOutlined } from '@ant-design/icons-vue';
import { WithNil } from '@/model/basic-model';
import { AccountDto, BaseInfoDto, DisplayInfoDto } from '@/model/account-model';
import { klona } from 'klona';
import { DisplayInfoFormArray } from '@/model/const/form';

defineOptions({ name: 'DisplayInfo' });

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

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  formGroup: WithNil<DisplayInfoDto>;
  formArray: any;
}>({
  projectInfo: null,
  formGroup: null,
  formArray: DisplayInfoFormArray
});
// const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
});
watchEffect(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  state.formGroup = props.info.item as DisplayInfoDto;
  console.log('watchEffect触发DisplayInfo', state.formGroup, state.formArray);
});
</script>
<style scoped lang="less"></style>
