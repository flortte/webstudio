import { createApp } from "vue";
import App from "./App.vue";
// 导入主题变量，也可以重写主题变量
import "vxe-table/lib/style.css";
import "vxe-pc-ui/lib/style.css";
import "vxe-pc-ui/styles/cssvar.scss";
import "vxe-table/styles/cssvar.scss";
import "vue3-colorpicker/style.css";
// import Antd from 'ant-design-vue';
import "ant-design-vue/dist/reset.css";
import { setupRouter } from "./router";
import { setupStore } from "./store";
import { setupI18n } from "@/locales/setupI18n";
import Vue3ColorPicker from "vue3-colorpicker";
import "uno.css";
import "./assets/icons/iconfont.js";
import "./style/index.less";
import { VxeUI, VxeTable } from "vxe-table";
import { VxeTooltip, VxeLoading } from "vxe-pc-ui";
import zhCN from "vxe-table/lib/locale/lang/zh-CN";
import Sortable, { MultiDrag } from "sortablejs";
import "vxe-pc-ui/es/vxe-ui/index.js";

async function bootstrap() {
  const app = createApp(App);
  // app.use(Antd);
  app.use(Vue3ColorPicker);
  app.use(VxeTooltip);
  app.use(VxeLoading);
  app.use(VxeTable);
  VxeUI.setI18n("zh-CN", zhCN);
  VxeUI.setLanguage("zh-CN");
  // pinia 存储
  setupStore(app);
  // 根路由注册
  setupRouter(app);
  // Multilingual configuration
  // 多语言配置
  // Asynchronous case: language files may be obtained from the server side
  // 异步案例：语言文件可能从服务器端获取
  await setupI18n(app);
  Sortable.mount(new MultiDrag());
  // router-guard
  // 路由守卫
  // setupRouterGuard(router);

  // Register global directive
  // 注册全局指令
  // setupGlobDirectives(app);

  // Configure global error handling
  // 配置全局错误处理
  // setupErrorHandle(app);

  // https://next.router.vuejs.org/api/#isready
  // await router.isReady();

  app.mount("#app");
}

bootstrap();
