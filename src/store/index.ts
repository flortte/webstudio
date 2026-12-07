import type { App } from 'vue';
import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'; //引入持久化插件

const store = createPinia(); //创建pinia实例
store.use(piniaPluginPersistedstate); //将插件添加到 pinia 实例上

export function setupStore(app: App<Element>) {
  app.use(store);
}

export { store };
