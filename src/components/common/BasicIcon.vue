<template>
  <CustomIcon
    v-if="type === 'custom'"
    :compStyle="state.iconStyle"
    :size="size"
    :name="icon"
  ></CustomIcon>
  <span v-else-if="type === 'iconify'" :style="state.iconStyle">
    <Icon :icon="icon" />
  </span>
  <component v-else :style="state.iconStyle" :is="antdIcon(icon || '')" />
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  toRefs,
  onMounted,
  watchEffect,
  computed,
  h
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal } from 'ant-design-vue';
import * as $icon from '@ant-design/icons-vue';
import { Icon } from '@iconify/vue';

defineOptions({ name: 'BasicIcon' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();

const props = defineProps({
  compStyle: {
    type: Object,
    default: {}
  },
  icon: String,
  color: String,
  size: {
    type: Number,
    default: 22
  },
  type: {
    type: String,
    default: 'common'
  } // common / custom
});
const antdIcon = (name: string) => {
  const icons: any = $icon;
  return () => h(icons[name]);
};
const state = reactive<{
  iconStyle: any;
}>({
  iconStyle: {}
});
onMounted(() => {
  //console.log('onMounted')
  Object.assign(state.iconStyle, props.compStyle);
  if (props.size) {
    state.iconStyle.width = `22px`;
    state.iconStyle.height = `22px`;
    state.iconStyle.fontSize = `22px`;
  }
});
watchEffect(() => {});
</script>
<style scoped lang="less"></style>
