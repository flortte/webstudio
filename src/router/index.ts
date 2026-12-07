import type { RouteRecordRaw } from 'vue-router';
import type { App } from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import {
  createRouter,
  createWebHashHistory,
  createWebHistory
} from 'vue-router';
import { basicRoutes } from './basic';
import { dbInit } from '@/utils/db/db';
import { useRoutePageStoreWithOut } from '@/store/modules/route';

const store = useAccountListStoreWithOut();
const routeStore = useRoutePageStoreWithOut();

// 白名单应该包含基本静态路由
const WHITE_NAME_LIST: string[] = [];
const getRouteNames = (array: any[]) =>
  array.forEach(item => {
    WHITE_NAME_LIST.push(item.name);
    getRouteNames(item.children || []);
  });
getRouteNames(basicRoutes);

// app router
// 创建一个可以被 Vue 应用程序使用的路由实例
export const router = createRouter({
  // 创建一个 hash 历史记录。
  history: createWebHashHistory(import.meta.env.VITE_PUBLIC_PATH),
  // 应该添加到路由的初始路由列表。
  routes: basicRoutes as unknown as RouteRecordRaw[],
  // 是否应该禁止尾部斜杠。默认为假
  strict: true,
  scrollBehavior: () => ({ left: 0, top: 0 })
});
router.beforeEach((to, from) => {
  //console.log('全局路由守卫', to, from);
  // pinia插件无法生效，故手动实现数据持久化，重新取出db数据赋值给store
  if (!store.accountList.length) {
    dbInit(2, {}).then((res: any) => {
      if (res && res?.accountList?.length) {
        Object.assign(store.$state, res);
      }
      return true;
    });
    // dbInit(2, {}, 'route').then((res: any) => {
    //   if (res) {
    //     Object.assign(routeStore.$state, res);
    //   }
    //   return true;
    // });
  } else {
    return true;
  }
});
router.onError(error => {
  if (error.message.includes('Failed to fetch dynamically imported module')) {
    // reload()：类似于点击浏览器上的刷新页面按钮
    window.location.reload();
  }
});
// reset router
export function resetRouter() {
  router.getRoutes().forEach(route => {
    const { name } = route;
    if (name && !WHITE_NAME_LIST.includes(name as string)) {
      router.hasRoute(name) && router.removeRoute(name);
    }
  });
}

// config router
// 配置路由器
export function setupRouter(app: App<Element>) {
  app.use(router);
}
