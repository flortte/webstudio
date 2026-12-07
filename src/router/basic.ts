import { defineAsyncComponent } from 'vue';

export const LAYOUT = () => import('@/components/index.vue');

export const basicRoutes = [
  {
    path: '/',
    name: 'index',
    component: LAYOUT,
    children: [
      // 业务模型
      {
        path: 'model',
        name: 'model',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 账套
      {
        path: 'project',
        name: 'project',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 主页
      {
        path: 'home',
        name: 'home',
        component: () => import('@/components/home/index.vue')
      },
      // 业务字典
      {
        path: 'dictionaries/:name/:key',
        name: 'dictionaries',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      {
        path: 'dictionaries-field/:name/:key',
        name: 'dictionaries-field',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 业务空间
      {
        path: 'space/:name/:key',
        name: 'space',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 业务空间:文件夹
      {
        path: 'catalog/:name/:key',
        name: 'catalog',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 业务空间:模块
      {
        path: 'module/:name/:key',
        name: 'module',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 字段集列表
      {
        path: 'module/:name/:key/groups',
        name: 'groups',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 字段集
      {
        path: 'groups/:name/:key',
        name: 'group',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 填充
      {
        path: 'module/:name/:key/fill',
        name: 'fill',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 链接
      {
        path: 'module/:name/:key/link',
        name: 'link',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 查询
      {
        path: 'module/:name/:key/query',
        name: 'query',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // APP设计
      // {
      //   path: 'module/:name/:key/design',
      //   name: 'design',
      //   component: defineAsyncComponent(
      //     () => import('@/components/app/index.vue')
      //   )
      // },
      // 权限
      {
        path: 'permission/:name/:key',
        name: 'permission',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 语言资源
      {
        path: 'language/:name/:key',
        name: 'language',
        component: defineAsyncComponent(
          () => import('@/components/module/FLQ.vue')
        )
      },
      // 账套管理
      {
        path: 'history/:name/:key',
        name: 'history',
        component: () => import('@/components/history/index.vue')
      },
      // 模块管理
      {
        path: 'moduleManage/:name/:key',
        name: 'moduleManage',
        component: defineAsyncComponent(
          () => import('@/components/moduleManage/index.vue')
        )
      },
      // // 账套校验
      {
        path: 'check/:name/:key',
        name: 'check',
        component: () => import('@/components/check/index.vue')
      },
      // 搜索结果页
      {
        path: 'search/:name/:key',
        name: 'search',
        component: () => import('@/components/search/index.vue')
      },
      // 404页面
      {
        path: ':pathMatch(.*)*',
        name: 'PageNotFound',
        meta: {
          title: '404NotFound'
        },
        component: defineAsyncComponent(
          () => import('@/components/error/PageNotFound.vue')
        )
      }
      // {
      //   path: '404',
      //   name: 'page404',
      //   meta: {
      //     title: '莫有页面~',
      //     auth: false
      //   },
      //   component: _import('components/error/404')
      // },
      // {
      //   path: '403',
      //   name: 'page403',
      //   meta: {
      //     title: '无权限~',
      //     auth: false
      //   },
      //   component: _import('components/error/403')
      // },
      // // 刷新页面 必须保留
      // {
      //   path: 'refresh',
      //   name: 'refresh',
      //   hidden: true,
      //   component: _import('components/function/refresh')
      // },
      // // 页面重定向 必须保留
      // {
      //   path: 'redirect/:route*',
      //   name: 'redirect',
      //   hidden: true,
      //   component: _import('components/function/redirect')
      // }
    ]
  }
];
