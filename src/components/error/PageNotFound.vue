<template>
  <div>
    <a-result
      status="404"
      title="404"
      sub-title="很抱歉，你所访问的页面不存在！"
    >
      <template #extra>
        <a-button type="primary" @click="goBack">返回主页</a-button>
      </template>
    </a-result>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, toRefs, onMounted, watchEffect, computed } from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal } from 'ant-design-vue';
import { SearchOutlined } from '@ant-design/icons-vue';

defineOptions({ name: 'PageNotFound' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const state = reactive({});
onMounted(() => {
  //console.log('onMounted')
});
watchEffect(() => {});
function goBack() {
  store.selectLeft('home');
  store.changeRoute();
}
</script>
<style scoped lang="less"></style>
