<template>
  <a-config-provider
    v-if="isShow"
    :locale="getAntdLocale"
    :theme="app.themeConfig"
  >
    <router-view></router-view>
  </a-config-provider>
</template>

<script setup lang="ts">
import { useLocale } from '@/locales/useLocale';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useAppStore } from '@/store/modules/app';

const { getAntdLocale } = useLocale();
const app = useAppStore();

const isShow = ref(true);
const theme = ref<string>('light');
const getDiffTheme = computed(() => {
  if (theme.value === 'light') {
    return {
      colorPrimary: '#1890ff',
      colorBgBase: '#fff'
    };
  } else {
    return {
      colorPrimary: '#1890ff',
      colorBgBase: '#242424'
    };
  }
});

onMounted(() => {
  theme.value = localStorage.getItem('webstudio_theme')
    ? localStorage.getItem('webstudio_theme') || 'light'
    : theme.value;
  const htmlRoot = document.getElementById('htmlRoot');
  if (theme.value && htmlRoot) {
    htmlRoot.setAttribute('data-theme', theme.value);
  }
});

if (import.meta.env.PROD) {
  const confirmUnload = (e: BeforeUnloadEvent) => {
    e.preventDefault();
    e.returnValue = true; // 兼容旧版浏览器
  };

  onMounted(() => {
    window.addEventListener('beforeunload', confirmUnload);
  });
  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', confirmUnload);
  });
}
</script>

<style scoped>
.logo {
  height: 6em;
  padding: 1.5em;
  will-change: filter;
  transition: filter 300ms;
}
.logo:hover {
  filter: drop-shadow(0 0 2em #646cffaa);
}
.logo.vue:hover {
  filter: drop-shadow(0 0 2em #42b883aa);
}
</style>
