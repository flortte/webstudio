<template>
  <div
    ref="containerRef"
    class="custom-splitter"
    :class="{ 'is-dragging': isDragging, 'is-collapsed': isCollapsed }"
  >
    <!-- Left Pane -->
    <div
      class="splitter-pane splitter-pane-left"
      :style="leftPaneStyle"
    >
      <slot name="left"></slot>
      <slot name="pane1"></slot>
      <slot name="default" v-if="!$slots.left && !$slots.pane1"></slot>
    </div>

    <!-- Split Bar (Divider) -->
    <div
      class="splitter-bar"
      :style="{ width: splitBarSize }"
      @mousedown="onMouseDown"
    >
      <div class="splitter-bar-line"></div>
      <!-- Collapse Button -->
      <a-tooltip v-if="collapsible" :title="isCollapsed ? '展开面板' : '折叠面板'">
      <div
        class="splitter-collapse-btn"
        :class="collapseBtnClass"
        :aria-label="isCollapsed ? '展开面板' : '折叠面板'"
        @mousedown.stop
        @click.stop="toggleCollapse"
      >
        <svg
          class="collapse-icon"
          viewBox="0 0 1024 1024"
          width="10"
          height="10"
          fill="currentColor"
        >
          <path
            v-if="shouldShowLeftArrow"
            d="M724 218.3V141c0-6.7-7.7-10.4-12.9-6.3L260.3 486.8c-16.4 12.8-16.4 37.5 0 50.3l450.8 352.1c5.3 4.1 12.9.4 12.9-6.3v-77.3c0-4.9-2.3-9.6-6.1-12.6l-360-281 360-281.1c3.8-3 6.1-7.7 6.1-12.6z"
          />
          <path
            v-else
            d="M288 789.7V867c0 6.7 7.7 10.4 12.9 6.3l450.8-352.1c16.4-12.8 16.4-37.5 0-50.3L300.9 118.8c-5.3-4.1-12.9-.4-12.9 6.3v77.3c0 4.9 2.3 9.6 6.1 12.6l360 281-360 281.1c-3.8 3-6.1 7.7-6.1 12.6z"
          />
        </svg>
      </div>
      </a-tooltip>
    </div>

    <!-- Right Pane -->
    <div
      class="splitter-pane splitter-pane-right"
      :style="rightPaneStyle"
    >
      <slot name="right"></slot>
      <slot name="pane2"></slot>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onUnmounted, CSSProperties } from 'vue';

defineOptions({ name: 'Splitter' });

const props = withDefaults(
  defineProps<{
    /** 初始左侧面板宽度（如 "60%", "69%", 60） */
    size?: string | number;
    /** 分割条宽度，默认 2px */
    splitBarSize?: string;
    /** 左侧最小宽度百分比（如 "20%", 20） */
    minLeft?: string | number;
    /** 左侧最大宽度百分比（如 "80%", 80） */
    maxLeft?: string | number;
    /** 右侧最小宽度百分比（如 "15%", 15） */
    minRight?: string | number;
    /** 是否可折叠 */
    collapsible?: boolean;
    /** 折叠方向：'before'（折叠左侧）或 'after'（折叠右侧） */
    collapseDirection?: 'before' | 'after';
  }>(),
  {
    size: '50%',
    splitBarSize: '2px',
    minLeft: '10%',
    maxLeft: '90%',
    minRight: '10%',
    collapsible: true,
    collapseDirection: 'after'
  }
);

const emit = defineEmits<{
  (e: 'size-change', size: string): void;
  (e: 'collapse', collapsed: boolean): void;
}>();

const containerRef = ref<HTMLElement | null>(null);
const isDragging = ref(false);
const isCollapsed = ref(false);

function parsePercent(val: string | number, fallback: number): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const num = parseFloat(val.replace('%', ''));
    if (!isNaN(num)) return num;
  }
  return fallback;
}

const leftPercent = ref(parsePercent(props.size, 50));
const savedLeftPercent = ref(leftPercent.value);

const minLeftVal = computed(() => parsePercent(props.minLeft, 10));
const maxLeftVal = computed(() => {
  const parsedMax = parsePercent(props.maxLeft, 90);
  const fromRight = 100 - parsePercent(props.minRight, 10);
  return Math.min(parsedMax, fromRight);
});

// 折叠箭头朝向判断
const shouldShowLeftArrow = computed(() => {
  if (props.collapseDirection === 'after') {
    // 默认未折叠时箭头向右（>），折叠后恢复向左（<）
    return isCollapsed.value;
  } else {
    // collapseDirection === 'before'
    // 默认未折叠时箭头向左（<），折叠后恢复向右（>）
    return !isCollapsed.value;
  }
});

const collapseBtnClass = computed(() => {
  return props.collapseDirection === 'after' ? 'next' : 'prev';
});

const leftPaneStyle = computed<CSSProperties>(() => {
  if (isCollapsed.value) {
    if (props.collapseDirection === 'before') {
      return { width: '0%', display: 'none', overflow: 'hidden' };
    } else {
      return { width: '100%', flex: '1 1 100%' };
    }
  }
  return {
    width: `${leftPercent.value}%`,
    flex: `0 0 ${leftPercent.value}%`
  };
});

const rightPaneStyle = computed<CSSProperties>(() => {
  if (isCollapsed.value) {
    if (props.collapseDirection === 'after') {
      return { width: '0%', display: 'none', overflow: 'hidden' };
    } else {
      return { width: '100%', flex: '1 1 100%' };
    }
  }
  const rightWidth = 100 - leftPercent.value;
  return {
    width: `${rightWidth}%`,
    flex: `0 0 ${rightWidth}%`
  };
});

let startX = 0;
let startWidthPx = 0;
let containerWidthPx = 0;

function onMouseDown(e: MouseEvent) {
  if (isCollapsed.value || !containerRef.value) return;
  e.preventDefault();
  isDragging.value = true;
  startX = e.clientX;
  containerWidthPx = containerRef.value.getBoundingClientRect().width;
  startWidthPx = (containerWidthPx * leftPercent.value) / 100;

  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
}

function onMouseMove(e: MouseEvent) {
  if (!isDragging.value || containerWidthPx <= 0) return;
  const deltaX = e.clientX - startX;
  const newWidthPx = startWidthPx + deltaX;
  let newPercent = (newWidthPx / containerWidthPx) * 100;

  newPercent = Math.max(minLeftVal.value, Math.min(maxLeftVal.value, newPercent));
  leftPercent.value = Math.round(newPercent * 10) / 10;
  emit('size-change', `${leftPercent.value}%`);
}

function onMouseUp() {
  if (!isDragging.value) return;
  isDragging.value = false;
  window.removeEventListener('mousemove', onMouseMove);
  window.removeEventListener('mouseup', onMouseUp);
  emit('size-change', `${leftPercent.value}%`);
}

function toggleCollapse() {
  if (!isCollapsed.value) {
    savedLeftPercent.value = leftPercent.value;
    isCollapsed.value = true;
    emit('collapse', true);
  } else {
    leftPercent.value = savedLeftPercent.value;
    isCollapsed.value = false;
    emit('collapse', false);
    emit('size-change', `${leftPercent.value}%`);
  }
}

function collapse() {
  if (!isCollapsed.value) toggleCollapse();
}

function expand() {
  if (isCollapsed.value) toggleCollapse();
}

function setSize(newSize: string | number) {
  leftPercent.value = parsePercent(newSize, leftPercent.value);
  emit('size-change', `${leftPercent.value}%`);
}

onMounted(() => {
  leftPercent.value = parsePercent(props.size, 50);
});

onUnmounted(() => {
  window.removeEventListener('mousemove', onMouseMove);
  window.removeEventListener('mouseup', onMouseUp);
});

defineExpose({
  collapse,
  expand,
  toggleCollapse,
  setSize,
  isCollapsed,
  leftPercent
});
</script>

<style scoped lang="less">
.custom-splitter {
  display: flex;
  flex-direction: row;
  width: 100%;
  height: 100%;
  overflow: hidden;
  position: relative;
  user-select: auto;

  &.is-dragging {
    user-select: none;
    cursor: col-resize;
  }
}

.splitter-pane {
  height: 100%;
  overflow: auto;
  position: relative;
  z-index: 1;
  box-sizing: border-box;
}

.splitter-bar {
  flex: 0 0 2px;
  position: relative;
  cursor: col-resize;
  z-index: 20;
  background-color: var(--splitter-bar-bg, #f2f2f3);
  transition: background-color 0.2s;

  // 扩展拖拽热区，方便鼠标拾取
  &::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: -3px;
    right: -3px;
    z-index: 1;
  }

  &:hover,
  &:active {
    background-color: #2179fc !important;
  }
}

.splitter-collapse-btn {
  position: absolute;
  top: 43.4%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 14px;
  height: 38px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 10;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
  background-color: var(--splitter-bar-bg, #f2f2f3);
  border: 1px solid var(--splitter-border-color, #dfe1e6);
  color: var(--splitter-btn-color, #595959);
  transition: all 0.2s ease;

  &:hover {
    background-color: #2179fc !important;
    border-color: #2179fc !important;
    color: #ffffff !important;
  }
}

// 配色方案：适配明暗模式
:global([data-theme='light']) {
  --splitter-bar-bg: #f2f2f3;
  --splitter-border-color: #dfe1e6;
  --splitter-btn-color: #595959;
}

:global([data-theme='dark']) {
  --splitter-bar-bg: #252b3a;
  --splitter-border-color: #3e4141;
  --splitter-btn-color: #a6adb4;
}
</style>
