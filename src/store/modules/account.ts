import { defineStore } from 'pinia';
import { store } from '@/store';
import { router } from '@/router';
import {
  AccountDto,
  CVItemPropsNewDto,
  CardInfoDto,
  CatalogModuleInfoDto,
  FillInfoDto,
  ReusableRouteDto
} from '@/model/account-model';
import { WithNil } from '@/model/basic-model';
import { dbInit } from '@/utils/db/db';
import { ActivatedRouteType } from '#/menu';
import { isNil } from 'lodash-es';
import { parse, stringify } from 'zipson/lib';
import { markRaw, toRaw } from 'vue';
import { ComponentSchemaDto } from '@/model/design-model';
import { klona } from 'klona';

type RouteType = '#' | 'dictionarie' | 'project' | 'module';

export interface AccountListState {
  // 账套列表
  accountList: AccountDto[];
  // 选择的账套下标
  accountIndex: number;
  // 复制对象，可以是文件夹或模块
  copyData: WithNil<CVItemPropsNewDto>;
  moduleBusinessType: 'select' | 'verify' | 'search';
  // curRouteNodeList: any[];
  // 当前查看的业务模块
  curModule: WithNil<CatalogModuleInfoDto>;
  // 账套校验时的业务模块
  verifyModule: WithNil<CatalogModuleInfoDto>;
  // 账套全局搜索时的业务模块
  searchModule: WithNil<CatalogModuleInfoDto>;
  moduleSelectTime: WithNil<string>;
  // 多语言配置 默认写死支持简体，繁体，英文三种，可以添加
  curLanguages: string[];
  // 当前翻译的语种
  defaultLanguage: WithNil<string>;
  // 是否正在翻译
  isShowI18nInput: boolean;
  activatedRoute: ActivatedRouteType;
  activatedRouteKey: WithNil<string>;
  // 搜索内容
  searchContent: WithNil<string>;
  // app设计时选中的组件元素
  selectAppDesignComp: WithNil<ComponentSchemaDto>;
  // 右侧卡片信息
  curCardInfoData: WithNil<CardInfoDto>;
  formMode: 'normal' | 'compact';
  // 树节点数据
  menuTreeNodeCustomData: any;
  // 搜索信息
  searchInfo: any;
  // 列表显示模式
  displayMode: 'tiled' | 'list';
}

export const useAccountListStore = defineStore('account-list', {
  persist: {
    key: 'AccountStore', //存储名称
    storage: localStorage, // 存储方式
    paths: undefined, //指定 state 中哪些数据需要被持久化。[] 表示不持久化任何状态，undefined 或 null 表示持久化整个 state
    debug: true,
    serializer: {
      deserialize: parse,
      serialize: stringify
    }
  },
  state: (): AccountListState => ({
    accountList: [],
    accountIndex: 0,
    copyData: null,
    moduleBusinessType: 'select',
    // curRouteNodeList: [],
    curModule: null,
    verifyModule: null,
    searchModule: null,
    moduleSelectTime: null,
    curLanguages: [],
    defaultLanguage: null,
    // 是否正在翻译
    isShowI18nInput: false,
    // 激活路由
    activatedRoute: 'home',
    activatedRouteKey: null,
    // 路由标签列表
    searchContent: null,
    selectAppDesignComp: null,
    curCardInfoData: null,
    formMode: 'normal',
    menuTreeNodeCustomData: null,
    searchInfo: null,
    displayMode: 'tiled'
  }),
  getters: {
    getCopyData(state): any {
      return state.copyData;
    },
    getIndex(state) {
      return state.accountIndex;
    },
    /** 某个账套所有信息 */
    getProject(state) {
      return state.accountList[state.accountIndex];
    },
    /** 当前正在编辑的模块信息 */
    getCurModule(state) {
      return state.curModule;
    },
    /** 当前可配置的所有语种 */
    getCurLanguages(state) {
      return state.curLanguages || ['$00000804', '$00000409', '$00000404'];
    }
  },
  actions: {
    /**
     * 唯一动作：仅存储store数据
     */
    updateStore() {
      dbInit(1, this.$state).then(() => {
        console.log(`等待至本地数据库缓存成功！！`);
      });
    },
    setIndex(index: number, route: any) {
      if (route) {
        const curAccount = this.accountList[this.accountIndex];
        curAccount['curRoute'] = decodeURI(route.fullPath);
        curAccount['curRouteType'] = route.name;
      }
      this.accountIndex = index;
      const newAccount = this.accountList[this.accountIndex];
      if (newAccount['curRoute'] && newAccount['curRouteType']) {
        this.activatedRoute = newAccount['curRouteType'] as ActivatedRouteType;
        router.push(newAccount['curRoute']);
      } else {
        this.activatedRoute = 'model';
        this.changeRoute();
      }
      this.updateStore();
    },
    // 存储列表显示模式
    storeDisplayMode(mode: 'tiled' | 'list', isUpdate = true) {
      this.displayMode = mode;
      if (isUpdate) this.updateStore();
    },
    /**
     * 选择左侧栏
     * @param {Object} type
     */
    selectLeft(type: ActivatedRouteType, isUpdate = true) {
      this.activatedRoute = type;
      if (isUpdate) this.updateStore();
      return true;
    },
    changeRoute(
      content?: WithNil<string>,
      activatedRoute?: WithNil<ReusableRouteDto>
    ) {
      if (this.accountList.length > 0) {
        switch (this.activatedRoute) {
          case 'model':
            router.push('/model');
            break;
          case 'project':
            router.push('/project');
            break;
          case 'home':
            router.push('/home');
            break;
          case 'dictionaries':
            router.push('/dictionaries/' + '业务字典/' + 'dictionaries');
            break;
          case 'dictionaries-field':
            router.push(
              '/dictionaries-field/' +
                `${activatedRoute?.name}/` +
                activatedRoute?.rid
            );
            break;
          case 'check':
            this.moduleBusinessType = 'verify';
            router.push('/check/' + '账套校验/' + 'check');
            break;
          case 'language':
            router.push('/language/' + '语言资源/' + 'language');
            break;
          case 'permission':
            router.push('/permission/' + '权限/' + 'permission');
            break;
          case 'history':
            router.push('/history/' + '账套管理/' + 'history');
            break;
          case 'search':
            this.moduleBusinessType = 'search';
            router.push('/search/' + '搜索结果/' + content);
            break;
          case 'space':
            router.push('/space/' + '业务空间/' + 'space');
            break;
          case 'catalog':
            this.moduleBusinessType = 'select';
            console.log('选中左侧文件夹', activatedRoute);
            if (activatedRoute) {
              router.push(
                '/catalog/' + `${activatedRoute?.name}/` + activatedRoute?.rid
              );
            }
            break;
          case 'module':
            const params = this.curModule?.module;
            this.moduleBusinessType = 'select';
            console.log('选中左侧菜单', params);
            if (activatedRoute) {
              router.push(
                '/module/' +
                  `${activatedRoute?.displayName}/` +
                  activatedRoute?.rid
              );
            } else {
              router.push('/module/' + `${params?.name}/` + params?.rid);
            }
            break;
          case 'groups':
          case 'fill':
          case 'link':
          case 'query':
          case 'design':
            if (activatedRoute) {
              router.push(
                '/module/' +
                  `${activatedRoute?.name}/` +
                  `${activatedRoute?.rid}/` +
                  this.activatedRoute
              );
            }
            break;
          case 'group':
            if (activatedRoute) {
              router.push(
                '/groups/' +
                  `${activatedRoute?.name}/` +
                  `${activatedRoute?.rid}`
              );
            }
            break;
          case 'moduleManage':
            router.push('/moduleManage/' + '模块管理/' + 'moduleManage');
            break;
          default:
            router.push('/');
            break;
        }
      } else router.push('/');
    },
    storeSearchInfo(info: any, isUpdate = true) {
      this.searchInfo = toRaw(info);
      if (isUpdate) {
        this.updateStore();
      }
    },
    handleCatalogIndexForDraggable(list: AccountDto) {
      if (list && list.catalogs?.length) {
        let index = 2;
        list.catalogs.forEach(e => {
          e.IdIndex = index;
          index++;
        });
      }
    },
    resetCurProjectStatus() {
      const data =
        this.accountList[this.accountIndex]?.UIProperties?.Languages?.Item;
      if (data) {
        this.curLanguages = Array.isArray(data)
          ? data.map((e: any) => e['@Name'])
          : [data['@Name']];
      }
      if (!this.curLanguages?.length) {
        this.curLanguages = ['$00000804', '$00000409', '$00000404'];
      }
      this.defaultLanguage = '$00000804';
      // this.routeTabList = [];
    },
    /**
     * @description 编辑账套列表
     * @param type 操作类型
     * @param list 操作账套
     * @param index 操作账套下标
     */
    setAccountList(
      type: string,
      list: AccountDto,
      index?: WithNil<number>,
      isUpdate = true
    ) {
      console.log('setAccountList触发');
      this.handleCatalogIndexForDraggable(list);
      if (type === 'add') {
        this.accountList.push(list);
        this.accountIndex = this.accountList.length - 1;
        this.resetCurProjectStatus();
        console.log('setAccountList', this.$state);
      }

      if (type === 'del' && !isNil(index)) {
        // this.routeTabs = this.routeTabs
        //   .filter(e => e.accountIndex !== index)
        //   .map(e => toRaw(e));
        this.accountList.splice(index, 1);
        this.accountIndex = 0;
        // this.routeTabs.forEach(e => {
        //   if (e.accountIndex > index) {
        //     e.accountIndex = e.accountIndex - 1;
        //   }
        // });
        // routeStore.storeRouteNodeList([], false);
        this.selectLeft('home');
        this.changeRoute();
      }
      if (type === 'set') {
        if (!isNil(index)) {
          if (index !== this.accountIndex) this.resetCurProjectStatus();
          this.accountIndex = index;
          this.accountList[this.accountIndex] = klona(list);
        } else {
          this.accountList[this.accountIndex] = klona(list);
        }
      }
      console.log('检查账套数据丢失', this.accountList[this.accountIndex]);
      if (isUpdate) {
        this.updateStore();
      }
    },
    batchSetAccountList(list: AccountDto[]) {
      this.accountList = list;
      this.accountIndex = 0;
      this.curModule = null;
      this.searchModule = null;
      this.selectLeft('home');
      this.changeRoute();
      this.updateStore();
    },
    /**
     * @description 复制内容更新
     */
    setCopy(params: CVItemPropsNewDto) {
      this.copyData = params;
      this.updateStore();
    },
    storeCurLanguage(newLanguages: any, isUpdate = true) {
      this.curLanguages = newLanguages;
      if (isUpdate) {
        if (!this.accountList[this.accountIndex].UIProperties.Languages) {
          this.accountList[this.accountIndex].UIProperties.Languages = {
            Item: []
          };
        }
        this.accountList[this.accountIndex].UIProperties.Languages.Item =
          this.curLanguages.map(e => {
            return {
              '@Name': e
            };
          });
        this.updateStore();
      }
      console.log('更新当前语种', this.curLanguages);
    },
    // 设置当前使用的语言
    setDefaultLanguage(newLanguage: any) {
      this.defaultLanguage = newLanguage;
      this.updateStore();
    },
    changeIsShowI18nInput() {
      this.isShowI18nInput = !this.isShowI18nInput;
      this.updateStore();
    },
    changeModuleBusinessType(type: 'select' | 'verify' | 'search') {
      this.moduleBusinessType = type;
      this.updateStore();
    },
    /**
     * 在账套中替换指定的模块数据
     * @param module
     */
    changeAppointedModule(module: CatalogModuleInfoDto, isCurModule?: boolean) {
      if (module.module) {
        this.accountList[this.accountIndex].catalogs[
          module.catalogIndex
        ].modules[module.moduleIndex] = module.module;
        if (isCurModule && this.curModule) {
          this.curModule.module = module.module;
          this.curModule.catalogIndex = module.catalogIndex;
          this.curModule.moduleIndex = module.moduleIndex;
        }
      }
    },
    /**
     *
     * @param module 取出的module数据
     * @param isCover 是否覆盖账套列表
     */
    storeCurModule(
      module: CatalogModuleInfoDto,
      isCover?: boolean,
      isUpdate = true
    ) {
      this.curModule = klona(toRaw(module));
      console.log('storeCurModule', this.curModule);
      if (isCover && module.module) {
        this.accountList[this.accountIndex].catalogs[
          module.catalogIndex
        ].modules[module.moduleIndex] = klona(module.module);
      }
      if (module.type === 'select') {
        const now = new Date(); // 获取当前时间
        const hours = now.getHours(); // 小时
        const minutes = now.getMinutes(); // 分钟
        const seconds = now.getSeconds(); // 秒钟

        // 格式化时间为 HH:MM:SS
        this.curModule.moduleSelectTime = `${hours
          .toString()
          .padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds
          .toString()
          .padStart(2, '0')}`;
      }
      if (isUpdate) {
        this.updateStore();
      }
    },
    /**
     * @param module 取出的module数据
     * @param isCover 是否覆盖账套列表
     */
    storeVerifyModule(module: CatalogModuleInfoDto, isCover?: boolean) {
      this.verifyModule = markRaw(module);
      console.log('storeVerifyModule', this.verifyModule);
      this.updateStore();
    },
    /**
     * @param module 取出的module数据
     * @param isCover 是否覆盖账套列表
     */
    storeSearchModule(module: CatalogModuleInfoDto, isCover?: boolean) {
      this.searchModule = markRaw(module);
      console.log('storeSearchModule', this.searchModule);
      this.updateStore();
    },
    /** 记录选中组件节点的数据 */
    onSelectDesignComp(data: ComponentSchemaDto) {
      this.selectAppDesignComp = markRaw(data);
      this.updateStore();
    },
    /** 保存当前显示卡片信息 */
    storeCardInfoData(
      type: string,
      data: any,
      moduleData: CatalogModuleInfoDto,
      indexDto: {
        parentIndex: WithNil<number>;
        index: WithNil<number>;
      },
      callback: () => void
    ) {
      switch (type) {
        case 'advanced':
          if (!moduleData || !moduleData.module) return;
          moduleData.module.advanced = toRaw(data);
          this.changeAppointedModule(
            {
              module: toRaw(moduleData.module),
              catalogIndex: moduleData.catalogIndex,
              moduleIndex: moduleData.moduleIndex,
              type: 'update',
              accountIndex: this.accountIndex
            },
            moduleData.module?.rid === this.curModule?.module?.rid
          );
          break;
        case 'formula':
          if (!moduleData || !moduleData.module) return;
          moduleData.module.groups[indexDto.parentIndex].fields[
            indexDto.index
          ].data = toRaw(data);
          this.changeAppointedModule(
            {
              module: toRaw(moduleData.module),
              catalogIndex: moduleData.catalogIndex,
              moduleIndex: moduleData.moduleIndex,
              type: 'update',
              accountIndex: this.accountIndex
            },
            moduleData.module?.rid === this.curModule?.module?.rid
          );
          break;
        case 'edit':
          if (!moduleData || !moduleData.module) return;
          moduleData.module.groups[indexDto.parentIndex].fields[
            indexDto.index
          ].edit = toRaw(data);
          this.changeAppointedModule(
            {
              module: toRaw(moduleData.module),
              catalogIndex: moduleData.catalogIndex,
              moduleIndex: moduleData.moduleIndex,
              type: 'update',
              accountIndex: this.accountIndex
            },
            moduleData.module?.rid === this.curModule?.module?.rid
          );
          break;
        case 'fill':
        case 'link':
        case 'query':
          if (!moduleData || !moduleData.module) return;
          const mappedDto: Record<any, string> = {
            fill: 'Fills',
            link: 'Links',
            query: 'Queries'
          };
          moduleData.module[mappedDto[type]][indexDto.index] = toRaw(
            data
          ) as FillInfoDto;
          this.changeAppointedModule(
            {
              module: toRaw(moduleData.module),
              catalogIndex: moduleData.catalogIndex,
              moduleIndex: moduleData.moduleIndex,
              type: 'update',
              accountIndex: this.accountIndex
            },
            moduleData.module?.rid === this.curModule?.module?.rid
          );
          break;
        default:
          break;
      }
      this.updateStore();
      callback();
    },
    storeMenuTreeNodeCustomData(data: any) {
      this.menuTreeNodeCustomData = toRaw(data);
      console.log('路由数据库', this.$state);
      this.updateStore();
    }
  }
});

// Need to be used outside the setup
export function useAccountListStoreWithOut() {
  return useAccountListStore(store);
}
