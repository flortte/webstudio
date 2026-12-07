import { defineStore } from 'pinia';
import { store } from '@/store';
import { parse, stringify } from 'zipson/lib';
import { WithNil } from '@/model/basic-model';
import { AppDesignStoreDto, ComponentSchemaDto } from '@/model/design-model';
import { isReactive, markRaw, toRaw } from 'vue';
import { dbInit } from '@/utils/db/db';
import { useAccountListStoreWithOut } from './account';

export interface AppDesignStore {
  // app设计时选中的组件元素
  selectAppDesignComp: WithNil<ComponentSchemaDto>;
  AppDesignList: AppDesignStoreDto[];
}

export const useAppDesignStore = defineStore('app-design', {
  persist: {
    key: 'AppDesignStore', //存储名称
    storage: localStorage, // 存储方式
    paths: undefined, //指定 state 中哪些数据需要被持久化。[] 表示不持久化任何状态，undefined 或 null 表示持久化整个 state
    debug: true,
    serializer: {
      deserialize: parse,
      serialize: stringify
    }
  },
  state: (): AppDesignStore => ({
    selectAppDesignComp: null,
    AppDesignList: []
  }),
  getters: {
    getCurDesignList(state) {
      return state.AppDesignList;
    }
  },
  actions: {
    mergeStoreData() {
      const accStore = useAccountListStoreWithOut();
      const dto = accStore.$state;
      Object.assign(dto, this.$state);
      dbInit(1, dto);
    },
    /** 记录选中组件节点的数据 */
    onSelectDesignComp(data: ComponentSchemaDto) {
      this.selectAppDesignComp = markRaw(data);
      this.mergeStoreData();
    },
    /**
     * 备份app设计数据
     */
    storeAppDesignList(data: AppDesignStoreDto[]) {
      this.AppDesignList = markRaw(data);
      this.mergeStoreData();
    }
  }
});
export function useAppDesignStoreWithOut() {
  return useAppDesignStore(store);
}
