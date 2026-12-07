<template>
  <svg
    :class="[$attrs.class, spin && 'svg-icon-spin']"
    :style="getStyle"
    :fill="fillColor"
    aria-hidden="true"
  >
    <use :xlink:href="symbolId" />
  </svg>
</template>

<script lang="ts" setup>
import { useAppStore } from '@/store/modules/app';
import { theme } from 'ant-design-vue';
import { pick } from 'lodash-es';
import type { CSSProperties } from 'vue';
import { computed, onMounted, watch, watchEffect } from 'vue';

defineOptions({ name: 'CustomIcon' });

const app = useAppStore();
const { useToken } = theme;

const props = defineProps({
  name: { type: String, required: true },
  size: {
    type: [Number, String],
    default: 16
  },
  spin: {
    type: Boolean,
    default: false
  },
  fillColor: {
    type: String,
    default: ''
  }
});
const symbolId = computed(() => {
  if (
    props.name === 'shujuzidian' ||
    props.name === 'shikong-kongjianxuanzhong' ||
    props.name === 'fileText'
  ) {
    let iconStr = `#icon-${props.name}`;
    switch (props.fillColor) {
      case '#333333':
        iconStr = `#icon-${props.name}`;
        break;
      case '#C4C4C4':
        iconStr = `#icon-${props.name}-light-disabled`;
        break;
      case '#5b5d67':
        iconStr = `#icon-${props.name}-dark-disabled`;
        break;
      case '#e8e5df':
        iconStr = `#icon-${props.name}-copy`;
        break;
      case '#2b85e4':
        iconStr = `#icon-${props.name}-inherit`;
        break;
      default:
        iconStr = `#icon-${props.name}`;
        break;
    }
    // console.log('计算后得出的icon', iconStr);
    return iconStr;
  } else {
    return `#icon-${props.name}`;
  }
});
const getStyle = computed((): CSSProperties => {
  const { size } = props;
  let s = `${size}`;
  s = `${s.replace('px', '')}px`;
  return {
    width: s,
    height: s,
    fontSize: s
  };
});
onMounted(() => {
  // console.log('onMounted', props);
});
</script>

<style lang="less" scoped>
.svg-icon {
  display: inline-block;
  overflow: hidden;
  fill: currentcolor;
  vertical-align: -0.15em;
}

.svg-icon-spin {
  animation: loadingCircle 1s infinite linear;
}
</style>
