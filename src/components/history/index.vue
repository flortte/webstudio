<template>
  <div>
    <a-table
      bordered
      :loading="state.loading"
      :columns="columns"
      rowKey="name"
      :data-source="state.list"
    >
    </a-table>
  </div>
</template>

<script lang="ts" setup>
import { reactive, onMounted, watchEffect } from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { ColumnType } from 'ant-design-vue/es/table';
import { GetHistoryList } from '@/api/history';

defineOptions({ name: 'history' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const state = reactive<{
  loading: boolean;
  list: any[];
}>({
  loading: false,
  list: []
});
const columns: ColumnType[] = [
  {
    title: '版本',
    dataIndex: 'name'
  },
  {
    title: '描述',
    dataIndex: 'description',
    width: 400
  },
  {
    title: '创建时间',
    dataIndex: 'create_time',
    width: 200
  }
];
onMounted(() => {
  getHistoryList();
});
watchEffect(() => {});
function getHistoryList() {
  state.loading = true;
  GetHistoryList()
    .then(res => {
      state.list = res;
      state.loading = false;
    })
    .catch(() => {
      state.list = [];
      state.loading = false;
    });
}
</script>
<style scoped lang="less"></style>
