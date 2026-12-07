import { defineStore } from 'pinia';
import { store } from '@/store';
import { parse, stringify } from 'zipson/lib';
import { WithNil } from '@/model/basic-model';
import { isReactive, markRaw, toRaw } from 'vue';
import { dbInit } from '@/utils/db/db';
import { useAccountListStoreWithOut } from './account';
import { klona } from 'klona';

export interface RoutePageStore {
  // 树节点数据
  menuTreeNodeCustomData: any;
  curRouteNodeList: any[];
}

export const useRoutePageStore = defineStore('route-page', {
  persist: {
    key: 'RoutePageStore', //存储名称
    storage: localStorage, // 存储方式
    paths: undefined, //指定 state 中哪些数据需要被持久化。[] 表示不持久化任何状态，undefined 或 null 表示持久化整个 state
    debug: true,
    serializer: {
      deserialize: parse,
      serialize: stringify
    }
  },
  state: (): RoutePageStore => ({
    curRouteNodeList: [],
    menuTreeNodeCustomData: null
  }),
  getters: {
    // getCurDesignList(state) {
    //   return state.AppDesignList;
    // }
  },
  actions: {
    /**
     * 唯一动作：仅存储store数据
     */
    updateStore() {
      dbInit(1, klona(this.$state), 'route').then(() => {
        console.log(`等待RoutePageStore数据库缓存成功！！`, this.$state);
      });
    },
    storeRouteNodeList(list: any[], isUpdate = true) {
      this.curRouteNodeList = toRaw(list);
      if (isUpdate) {
        this.updateStore();
      }
    },
    storeMenuTreeNodeCustomData(data: any) {
      this.menuTreeNodeCustomData = toRaw(data);
      console.log('路由数据库', this.$state);
      // this.updateStore();
    }
  }
});
export function useRoutePageStoreWithOut() {
  return useRoutePageStore(store);
}
