import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { theme } from 'ant-design-vue';
import { store } from '@/store';
import variables from '@/style/variables.module.scss';
import { addClass, hasClass, removeClass } from '@/utils/domUtils';

/**
 * app 配置
 */
export const useAppStore = defineStore(
  'app',
  () => {
    // const themeName = ref('red'); // 主题名称
    const darkMode = ref('light'); // 颜色模式
    const darkModeComp = computed(() => {
      document.documentElement.setAttribute('data-dark', darkMode.value);
      return darkMode.value;
    });
    const themeConfig = computed(() => {
      // 主题配置
      return {
        token: {
          colorPrimary:
            variables[darkMode.value + '-' + 'colorPrimary'] || '#27ba9b',
          // colorSuccess: '#1dc779',
          // colorWarning: '#ffb302',
          // colorError: '#cf4444',
          colorInfo:
            variables[darkMode.value + '-' + 'colorPrimary'] || '#27ba9b',
          colorBgLayout:
            variables[darkMode.value + '-' + 'colorBgLayout'] || '#27ba9b',
          colorBgContainer:
            variables[darkMode.value + '-' + 'colorBgContainer'] || '#27ba9b',
          colorBorderBg:
            variables[darkMode.value + '-' + 'colorBorderBg'] || '#27ba9b',
          colorBorder:
            variables[darkMode.value + '-' + 'colorBorder'] || '#27ba9b',
          colorFill: variables[darkMode.value + '-' + 'colorFill'] || '#27ba9b',
          wireframe: true
        },
        algorithm:
          darkMode.value === 'light'
            ? theme.defaultAlgorithm
            : theme.darkAlgorithm
      };
    });
    // const setThemeName = (value: string) => {
    //   themeName.value = value;
    // };
    const toggleDarkMode = () => {
      darkMode.value = darkMode.value === 'light' ? 'dark' : 'light';
      localStorage.setItem('webstudio_theme', darkMode.value);
      const htmlRoot = document.getElementById('htmlRoot');
      if (!htmlRoot) {
        return;
      }
      const hasDarkClass = hasClass(htmlRoot, 'dark');
      if (darkMode.value === 'dark') {
        htmlRoot.setAttribute('data-theme', 'dark');
        if (!hasDarkClass) {
          addClass(htmlRoot, 'dark');
        }
      } else {
        htmlRoot.setAttribute('data-theme', 'light');
        if (hasDarkClass) {
          removeClass(htmlRoot, 'dark');
        }
      }
    };
    return {
      // themeName,
      themeConfig,
      darkMode,
      darkModeComp,
      // setThemeName,
      toggleDarkMode
    };
  },
  {
    persist: true // 开启持久化
  }
);
export function useAppStoreWithOut() {
  return useAppStore(store);
}
