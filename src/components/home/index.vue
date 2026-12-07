<template>
  <div class="home">
    <!-- <InterdependentAccount></InterdependentAccount> -->
  </div>
</template>

<script lang="ts" setup>
import { onMounted, watchEffect } from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { App } from 'ant-design-vue';

defineOptions({ name: 'home' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const { message, modal } = App.useApp();

onMounted(() => {
  //
});
watchEffect(() => {});
</script>
<style scoped lang="less">
.search-input {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}
</style>
