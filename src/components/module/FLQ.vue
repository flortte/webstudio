<template>
  <div style="height: 97%">
    <Splitter
      class="splitter"
      :class="{ 'assistant-replaces-properties': assistantReplacesProperties }"
      size="69%"
      minLeft="20%"
      minRight="15%"
      :collapsible="true"
      collapseDirection="after"
      splitBarSize="2px"
      :style="{
        backgroundColor: token.colorBgLayout
      }"
      @size-change="onSplitterSizeChange"
    >
      <template #left>
        <div class="pane-content">
          <InfoList
            :info="state.list"
            :type="state.selectType"
            :bigType="state.routeType"
            :canSearch="
              state.selectType === 'permission' ||
              state.selectType === 'language'
            "
            :parentIndex="state.parentIndex"
            :viewSize="state.viewSize"
            :updateDatas="state.batchSelectDatas"
            :locatedPath="calcDisplayPath"
            @onUpdate="onListUpdate"
            @onListUpdate="onListUpdate"
            @onSelectChange="onSelectChange"
            @onBatchSelectChange="onBatchSelectChange"
          ></InfoList>
        </div>
      </template>
      <template #right>
        <div
          style="height: 100%"
          id="info"
          v-if="state.selectType === 'design' || state.bindCompData?.info"
        >
          <component
            :is="currentComp"
            :key="componentKey"
            v-bind="state.bindCompData"
            @onUpdate="onDataUpdate"
            @onUpdateAll="updateList(true)"
          ></component>
        </div>
      </template>
    </Splitter>
  </div>
</template>

<script lang="ts" setup>
import Splitter from "@/components/common/Splitter.vue";
import {
  ref,
  reactive,
  toRefs,
  onMounted,
  watchEffect,
  computed,
  markRaw,
  toRaw,
  watch,
  onUnmounted
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { onBeforeRouteUpdate, useRoute, useRouter } from "vue-router";
import { message, Modal, theme } from "ant-design-vue";
import { SearchOutlined } from "@ant-design/icons-vue";
import { useAppStore } from "@/store/modules/app";
import {
  AccountDto,
  BaseInfoDto,
  BasicFormItemDto,
  CatalogModuleInfoDto,
  ModuleInfoDto
} from "@/model/account-model";
import { WithNil } from "@/model/basic-model";
import { ActivatedModuleType, ActivatedRouteType } from "#/menu";
import { klona } from "klona";
import { AccountHelper } from "@/utils/account-helper";
import {
  CatalogInfoFormArray,
  DictionariesFieldInfoFormArray,
  DictionariesInfoDtoFormArray,
  DisplayInfoFormArray,
  FieldInfoFormArray,
  FillInfoFormArray,
  GroupInfoFormArray,
  LinkInfoFormArray,
  ModuleInfoFormArray,
  PermissionInfoFormArray,
  ProjectInfoFormArray,
  QueryInfoFormArray
} from "@/model/const/form";
import { useRoutePageStoreWithOut } from "@/store/modules/route";
import { MainMenu, ModuleMenu } from "@/model/const/menu";
import { isNil } from "lodash-es";
import { AutoTranslateDatas, defaultI18nDatas } from "@/model/const/language";

defineOptions({ name: "FLQ" });

interface ListFieldInfoDto {
  item: BaseInfoDto;
  index: number;
  parentIndex: number;
  mode: "click" | "dbClick";
}
const props = defineProps({
  breadCrumb: {
    type: Array,
    default: []
  },
  nodeCustomData: {
    type: Object
  },
  clearBreadCrumb: Boolean,
  agentRevision: Number,
  assistantReplacesProperties: Boolean
});
const emits = defineEmits(["breadCrumbChange", "onUpdate", "agent-select"]);

const store = useAccountListStoreWithOut();
const routeStore = useRoutePageStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  list: BaseInfoDto[];
  selectType: WithNil<ActivatedModuleType>;
  routeType: WithNil<ActivatedRouteType>;
  curModule: WithNil<ModuleInfoDto>;
  selectItem: WithNil<ListFieldInfoDto>;
  bindCompData: any;
  loadingComponent: any;
  parentIndex: number;
  viewSize: WithNil<string>;
  formArray: Record<string, BasicFormItemDto[][]>;
  updateTimeStamp: string;
  isBatchSelect: boolean;
  batchSelectDatas: BaseInfoDto[];
  routeData: {
    from: any;
    to: any;
  };
  nodeCustomData: any;
  translateDatas: Record<string, any>;
}>({
  projectInfo: null,
  list: [],
  selectType: null,
  routeType: null,
  curModule: null,
  selectItem: null,
  bindCompData: {},
  loadingComponent: null,
  parentIndex: 0,
  viewSize: null,
  formArray: {},
  updateTimeStamp: Date.now().toLocaleString(),
  isBatchSelect: false,
  batchSelectDatas: [],
  routeData: {
    from: null,
    to: null
  },
  nodeCustomData: null,
  translateDatas: defaultI18nDatas
});
const currentComp = ref<any>(null);
const removeGuard = ref<any>(null);
const componentKey = computed(
  () => `${state.updateTimeStamp}${state.selectType}_${props.agentRevision ?? 0}`
);
const projectInfo = computed(() => store.accountList[store.accountIndex]);
const cardHeight = computed(
  () =>
    // props.breadCrumb.length ? 'calc(100% - 50px)' : 'calc(100% - 20px)'
    // new-design:9
    "calc(100% - 70px)"
);
const calcDisplayPath = computed(() => {
  if (state.selectType === "model") {
    return "业务模型";
  } else if (state.selectType === "group") {
    return (
      "业务模型." + store.accountList?.[store.accountIndex]?.name + ".业务字典"
    );
  } else if (state.routeType === "dictionaries-field") {
    return (
      projectInfo.value?.name +
      ".业务字典." +
      projectInfo.value?.dictionaries[state.parentIndex].name
    );
  } else if (state.selectType === "catalog") {
    return "业务模型." + projectInfo.value?.name + ".业务空间";
  } else if (state.selectType === "module") {
    return (
      projectInfo.value?.name +
      ".业务空间." +
      projectInfo.value?.catalogs[state.parentIndex]?.name
    );
  } else if (state.selectType === "groups") {
    return (
      projectInfo.value?.catalogs[state.curModule?.parentIndex]?.name +
      `.${state.curModule?.name}` +
      ".字段集"
    );
  } else if (state.selectType === "field") {
    return (
      projectInfo.value?.catalogs[state.curModule?.parentIndex]?.name +
      `.${state.curModule?.name}.` +
      state.nodeCustomData?.name
    );
  } else if (state.selectType === "permission") {
    return "业务模型." + projectInfo.value?.name + ".权限";
  } else if (state.selectType === "language") {
    return "业务模型." + projectInfo.value?.name + ".语言资源";
  } else {
    const mappedDto: Record<any, string> = {
      fill: "数据填充",
      link: "数据链接",
      query: "数据查询"
    };
    return (
      projectInfo.value?.catalogs[state.curModule?.parentIndex]?.name +
      `.${state.curModule?.name}.` +
      mappedDto[state.selectType!]
    );
  }
});
const getCurrentComponent = async (isSameType: boolean = false) => {
  let targetComp = null;
  console.log("当前显示卡片组件切换前", state.bindCompData, isSameType);

  switch (state.selectType) {
    case "model":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/ProjectInfo.vue")).default
        );
      }
      // state.formArray = ProjectInfoFormArray;
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        cardHeight: cardHeight
      };
      break;
    case "catalog":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/CatalogInfo.vue")).default
        );
      }
      // state.formArray = klona(CatalogInfoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        belongToList: state.list,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas,
        cardHeight: cardHeight
      };
      break;
    case "module":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/ModuleInfo.vue")).default
        );
      }
      // state.formArray = klona(ModuleInfoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        belongToList: state.list,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas,
        cardHeight: cardHeight,
        mode: "catalog-edit"
      };
      break;
    case "group":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/DictionariesInfo.vue")).default
        );
      }
      // state.formArray = klona(DictionariesInfoDtoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        belongToList: state.list,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas,
        cardHeight: cardHeight
      };
      break;
    case "groups":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/GroupInfo.vue")).default
        );
      }
      // state.formArray = klona(GroupInfoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        belongToList: state.list,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas,
        cardHeight: cardHeight
      };
      break;
    case "field":
      if (state.routeType === "dictionaries-field") {
        if (!isSameType) {
          targetComp = markRaw(
            (await import("@/components/info/FieldInfo.vue")).default
          );
        }
        // state.formArray = klona(DictionariesFieldInfoFormArray);
        state.bindCompData = {
          info: state.selectItem,
          type: "dictionaries",
          formArray: state.formArray,
          belongToList: state.list,
          isBatchSelect: state.isBatchSelect,
          batchSelectDatas: state.batchSelectDatas,
          cardHeight: cardHeight
        };
      } else {
        if (!isSameType) {
          targetComp = markRaw(
            (await import("@/components/info/FieldInfo.vue")).default
          );
        }
        // state.formArray = klona(FieldInfoFormArray);
        state.bindCompData = {
          info: state.selectItem,
          type: "module",
          moduleInfo: klona(state.curModule),
          formArray: state.formArray,
          mode: "common",
          belongToList: state.list,
          isBatchSelect: state.isBatchSelect,
          batchSelectDatas: state.batchSelectDatas,
          cardHeight: cardHeight
        };
      }
      break;
    case "fill":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/FillInfo.vue")).default
        );
      }
      // state.formArray = klona(FillInfoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        belongToList: state.list,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas,
        cardHeight: cardHeight
      };
      break;
    case "link":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/LinkInfo.vue")).default
        );
      }
      // state.formArray = klona(LinkInfoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        belongToList: state.list,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas,
        cardHeight: cardHeight
      };
      break;
    case "query":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/QueryInfo.vue")).default
        );
      }
      // state.formArray = klona(QueryInfoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        belongToList: state.list,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas,
        cardHeight: cardHeight
      };
      break;
    // case 'design':
    //   if (!isSameType) {
    //     targetComp = markRaw(
    //       (await import('@/components/app/DesignConfig.vue')).default
    //     );
    //   }
    //   state.bindCompData = {};
    //   break;
    case "permission":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/PermissionInfo.vue")).default
        );
      }
      // state.formArray = klona(PermissionInfoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        belongToList: state.list,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas,
        cardHeight: cardHeight
      };
      break;
    case "language":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/LanguageInfo.vue")).default
        );
      }
      // state.formArray = klona(PermissionInfoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        formArray: state.formArray,
        belongToList: state.list,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas,
        cardHeight: cardHeight
      };
      break;
    default:
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/DisplayInfo.vue")).default
        );
      }
      state.formArray = klona(DisplayInfoFormArray);
      state.bindCompData = {
        info: state.selectItem,
        cardHeight: cardHeight
      };
      break;
  }
  if (targetComp) {
    currentComp.value = targetComp;
  }
  console.log("当前显示卡片组件切换后", currentComp.value, state.bindCompData);
};
// 判断是否为同类型组件
const judgeSameComponent = () => {
  return (
    (state.selectType === "field" && route.name === "group") ||
    (state.selectType === "group" && route.name === "dictionaries") ||
    (state.selectType === "field" && route.name === "dictionaries-field") ||
    (state.selectType === "catalog" && route.name === "space") ||
    (state.selectType === "module" && route.name === "catalog")
  );
};
const getDefaultFormArray = () => {
  switch (state.selectType) {
    case "model":
      state.formArray = ProjectInfoFormArray;
      break;
    case "catalog":
      state.formArray = klona(CatalogInfoFormArray);
      break;
    case "module":
      state.formArray = klona(ModuleInfoFormArray);
      break;
    case "group":
      state.formArray = klona(DictionariesInfoDtoFormArray);
      break;
    case "groups":
      state.formArray = klona(GroupInfoFormArray);
      break;
    case "field":
      if (state.routeType === "dictionaries-field") {
        state.formArray = klona(DictionariesFieldInfoFormArray);
      } else {
        state.formArray = klona(FieldInfoFormArray);
      }
      break;
    case "fill":
      state.formArray = klona(FillInfoFormArray);
      break;
    case "link":
      state.formArray = klona(LinkInfoFormArray);
      break;
    case "query":
      state.formArray = klona(QueryInfoFormArray);
      break;
    case "permission":
      state.formArray = klona(PermissionInfoFormArray);
      break;
    case "language":
      state.formArray = klona(PermissionInfoFormArray);
      break;
    default:
      state.formArray = klona(DisplayInfoFormArray);
      break;
  }
};
onBeforeRouteUpdate((to, from) => {
  setTimeout(() => {
    console.log(
      "AAA-onBeforeRouteUpdate",
      to,
      from,
      state.selectType,
      route.name
    );
    state.routeType = route.name as ActivatedRouteType;
    if (to.params.key !== from.params.key) {
      console.log("满足条件");
      state.selectItem = null;
      state.bindCompData = {};
      state.batchSelectDatas = [];
      state.isBatchSelect = false;
      switch (route.name) {
        case "group":
        case "dictionaries-field":
          state.selectType = "field";
          break;
        case "space":
          state.selectType = "catalog";
          break;
        case "catalog":
          state.selectType = "module";
          break;
        case "module":
          state.selectType = "module-sort";
          break;
        case "dictionaries":
          state.selectType = "group";
          break;
        default:
          state.selectType = route.name as ActivatedModuleType;
          break;
      }
      updateList(true);
    }
  }, 10);
});
onMounted(() => {
  console.log("FLQ------------onMounted");
  state.routeType = route.name as ActivatedRouteType;
  switch (route.name) {
    case "group":
    case "dictionaries-field":
      state.selectType = "field";
      break;
    case "space":
      state.selectType = "catalog";
      break;
    case "catalog":
      state.selectType = "module";
      break;
    case "module":
      state.selectType = "module-sort";
      break;
    case "dictionaries":
      state.selectType = "group";
      break;
    default:
      state.selectType = route.name as ActivatedModuleType;
      break;
  }
  updateList();
  translateInfo();
  getDefaultFormArray();
  getCurrentComponent(false);
});
// router.beforeEach((to, from) => {
//   state.routeData = {
//     from,
//     to
//   };
//   console.log('FLQ全局路由变化:', state.routeData);
//   return true;
// });
watch(
  () => route.name,
  (currentValue, prevValue) => {
    console.log(
      "AAA-watch监听FLQ的route变化",
      currentValue,
      prevValue,
      state.routeType,
      state.selectType,
      state.selectItem
    );
    if (currentValue && currentValue !== prevValue) {
      state.routeType = currentValue as ActivatedRouteType;
      if (
        state.selectItem?.mode === "dbClick" ||
        (!(state.selectType === "field" && currentValue === "group") &&
          !(state.selectType === "group" && currentValue === "dictionaries") &&
          !(
            state.selectType === "field" &&
            currentValue === "dictionaries-field"
          ) &&
          !(state.selectType === "catalog" && currentValue === "space") &&
          !(state.selectType === "module" && currentValue === "catalog") &&
          !(state.selectType === "module-sort" && currentValue === "module") &&
          state.selectType !== currentValue)
      ) {
        console.log(
          "FLQ-C,类型切换--清空选中",
          state.selectItem,
          state.selectType,
          route.name
        );
        state.selectItem = null;
        state.bindCompData = {};
        state.batchSelectDatas = [];
        state.list = [];
        switch (route.name) {
          case "group":
          case "dictionaries-field":
            state.selectType = "field";
            break;
          case "space":
            state.selectType = "catalog";
            break;
          case "catalog":
            state.selectType = "module";
            break;
          case "module":
            state.selectType = "module-sort";
            break;
          case "dictionaries":
            state.selectType = "group";
            break;
          default:
            state.selectType = route.name as ActivatedModuleType;
            break;
        }
        console.log(
          "FLQ-C,类型切换以后",
          state.selectType,
          route.name,
          state.list
        );
        updateList();
      }
    }
  }
);
watch(
  () => props.breadCrumb[0]?.children[0]?.title,
  (currentValue, prevValue) => {
    // console.log('AAA-面包屑变化', currentValue);
    if (currentValue !== projectInfo.value?.name) {
      console.log("AAA-面包屑账套变化", currentValue);
      updateList();
      state.selectItem = null;
      currentComp.value = null;
    }
  }
);
watch(
  () => props.nodeCustomData,
  (currentValue, prevValue) => {
    console.log(
      "watch监听FLQ的props.nodeCustomData变化",
      currentValue,
      prevValue
    );
    state.curModule = props.nodeCustomData as ModuleInfoDto;
    console.log("更新当前模块", state.curModule, store.curModule?.module);
    if (
      state.curModule &&
      state.curModule.rid !== store.curModule?.module?.rid
    ) {
      store.storeCurModule(
        {
          module: toRaw(state.curModule),
          catalogIndex: state.curModule.parentIndex,
          moduleIndex: state.curModule.index,
          type: "update",
          accountIndex: store.accountIndex
        },
        true
      );
    }
  }
);
watch(
  () => props.clearBreadCrumb,
  (currentValue, prevValue) => {
    console.log(
      "watch监听FLQ的props.clearBreadCrumb变化",
      currentValue,
      prevValue
    );
    if (currentValue && state.selectType === "model") {
      updateList();
      state.bindCompData = {};
    }
  }
);
watchEffect(
  () => {
    // if (state.nodeCustomData?.rid === route?.params?.key) return;
    // projectInfo.value = klona(store.accountList[store.accountIndex]);
    // console.log('FLQ-C, watchEffect触发', state.selectType, route.name);
    // const oldList = klona(state.list);
    // console.log(
    //   '-------FLQ--------WatchEffect',
    //   state.selectType,
    //   state.routeType,
    //   state.curModule,
    //   state.list
    // );
    // if (state.list?.length !== oldList?.length) {
    //   state.selectItem = null;
    //   state.bindCompData = {};
    // }
  },
  {
    flush: "post",
    onTrigger(e) {
      // 所追踪数据更改时触发
      console.log("FLQ所追踪数据更改时触发", e);
    }
  }
);
function translateInfo() {
  Object.entries(AutoTranslateDatas).forEach(([key, value]: [string, any]) => {
    state.translateDatas[key] = value?.["$00000409"];
  });
}
function updateList(isRefresh = false) {
  const mappedDto: Record<any, string> = {
    groups: "groups",
    fill: "Fills",
    link: "Links",
    query: "Queries"
  };
  console.log(
    "当前根据类型更新list",
    state.selectType,
    state.batchSelectDatas,
    state.routeType
  );
  switch (state.selectType) {
    case "project":
      state.list =
        MainMenu[0].children?.[0]?.children?.map(e => {
          return {
            rid: e.key,
            name: e.label
          };
        }) || [];
      break;
    case "model": {
      const project = projectInfo.value;
      if (!project) return;
      const rid = project.uid || project.save_url || "";
      state.list = [{ ...project, rid } as AccountDto & BaseInfoDto];
      break;
    }
    // 业务字典
    case "group":
      state.list =
        klona(store.accountList?.[store.accountIndex]?.dictionaries) || [];
      break;
    case "catalog":
      state.list = projectInfo.value?.catalogs || [];
      break;
    case "module-sort":
      state.list =
        ModuleMenu?.map(e => {
          return {
            rid: e.key,
            name: e.label
          };
        }) || [];
      break;
    case "module":
      if (!projectInfo.value) return;
      state.parentIndex = projectInfo.value.catalogs.findIndex(
        e => e.rid === route.params?.key
      );
      state.list =
        projectInfo.value.catalogs.find(e => e.rid === route.params?.key)
          ?.modules || [];
      break;
    case "field":
      if (!isRefresh && state.batchSelectDatas.length > 1) return;
      if (state.routeType === "dictionaries-field") {
        if (!projectInfo.value) return;
        state.parentIndex = projectInfo.value.dictionaries.findIndex(
          e => e.rid === route.params?.key
        );
        state.list =
          projectInfo.value.dictionaries[state.parentIndex].fields || [];
      } else {
        console.log("未查找之前的数据", state.nodeCustomData, state.curModule);
        // if (
        //   !state.nodeCustomData ||
        //   state.nodeCustomData?.rid !== route.params.key
        // ) {
        state.nodeCustomData = AccountHelper.findSpecifiedTypeData(
          "group",
          route.params.key as string
        );
        console.log(
          "FLQ-field触发查找curGroup节点",
          route.params.key,
          state.nodeCustomData
        );
        // }
        state.parentIndex = state.nodeCustomData?.index;
        if (
          !state.curModule ||
          state.curModule?.rid !== state.nodeCustomData?.parentRid
        ) {
          state.curModule = AccountHelper.findSpecifiedTypeData(
            "module",
            state.nodeCustomData?.parentRid as string
          ) as any;
          console.log("FLQ-field触发查找curModule节点", state.curModule);
        }
        state.list = state.nodeCustomData?.fields || [];
        if (
          state.curModule &&
          state.curModule?.rid !== store.curModule?.module?.rid
        ) {
          store.storeCurModule(
            {
              module: toRaw(state.curModule),
              catalogIndex: state.curModule!.parentIndex,
              moduleIndex: state.curModule!.index,
              type: "update",
              accountIndex: store.accountIndex
            },
            true
          );
          console.log("FLQ-field触发存储curModule节点", state.curModule);
        }
        // if (state.curModule?.rid === curGroup?.parentRid) return;
        console.log("触发当前模块和列表更新", state.curModule, state.list);
      }
      break;
    case "groups":
    case "fill":
    case "link":
    case "query":
      if (!isRefresh && state.batchSelectDatas.length > 1) return;
      console.log(
        "fill,link,query,触发查找curModule节点",
        isRefresh,
        state.curModule
      );
      if (!state.curModule || isRefresh) {
        state.curModule = AccountHelper.findSpecifiedTypeData(
          "module",
          route.params.key as string
        ) as any;
      }
      console.log("当前路由key", route.params.key, state.curModule);
      if (
        state.curModule &&
        state.curModule?.rid !== store.curModule?.module?.rid
      ) {
        store.storeCurModule(
          {
            module: toRaw(state.curModule),
            catalogIndex: state.curModule!.parentIndex,
            moduleIndex: state.curModule!.index,
            type: "update",
            accountIndex: store.accountIndex
          },
          true
        );
        console.log("更新存储模块", store.curModule);
      }
      state.list = state.curModule?.[mappedDto[state.selectType as any]];
      break;
    case "permission":
      state.list = projectInfo.value?.permissions || [];
      break;
    case "language":
      state.list = projectInfo.value?.language_resources || [];
      break;
    default:
      break;
  }
  console.log("FLQ-C,更新完的list", state.curModule, state.list);
}
watch(() => props.agentRevision, () => {
  const prevRid = state.selectItem?.item?.rid;
  state.curModule = null;
  updateList(true);
  if (prevRid && Array.isArray(state.list)) {
    const matchedIdx = state.list.findIndex((item: any) => item?.rid === prevRid);
    if (matchedIdx >= 0) {
      state.selectItem = {
        ...state.selectItem,
        index: matchedIdx,
        ...(state.selectType === "field"
          ? { parentIndex: state.parentIndex }
          : {}),
        // 属性面板会初始化表单值，需要编辑副本。
        item: klona(toRaw(state.list[matchedIdx]))
      };
      if (state.bindCompData?.info) {
        state.bindCompData = {
          ...state.bindCompData,
          info: state.selectItem,
          ...(state.curModule ? { moduleInfo: toRaw(state.curModule) } : {})
        };
      }
      return;
    }
  }
  state.selectItem = null;
  state.bindCompData = {};
  currentComp.value = null;
});
function onBreadCrumbChange(breadCrumbList: any[]) {
  // console.log('DisplayList双击进入更新面包屑', breadCrumbList);
  emits("breadCrumbChange", breadCrumbList);
}
function onSelectChange(type: ActivatedModuleType, dto: ListFieldInfoDto) {
  emits("agent-select", dto?.item ? { name: dto.item.name, type } : null);
  console.log("获取传出的panel数据", type, dto, state.batchSelectDatas);
  if (!dto) {
    currentComp.value = null;
    state.selectItem = null;
    state.selectType = type;
  } else {
    state.selectItem = dto;
    if (state.selectType === "field") {
      state.selectItem.parentIndex = state.parentIndex;
    } else if (state.selectType === "module") {
      // store.storeCurModule(
      //   {
      //     module: toRaw(dto.item) as ModuleInfoDto,
      //     catalogIndex: dto.parentIndex,
      //     moduleIndex: dto.index,
      //     type: 'update',
      //     accountIndex: store.accountIndex
      //   },
      //   true
      // );
    }
    if (state.selectItem?.mode === "dbClick") {
      if (
        !["fill", "link", "query"].includes(
          state.selectType as ActivatedModuleType
        )
      ) {
        const breadCrumbList: any[] = props.breadCrumb || [];
        const parentDto = breadCrumbList[breadCrumbList.length - 1];
        const newDto = parentDto
          ? parentDto?.children?.find(e =>
              type === "module-sort"
                ? e.key.includes(dto?.item?.rid)
                : (type === "model" && e.key === "project") ||
                  e.key === dto?.item?.rid
            )
          : null;
        console.log("双击进入更新面包屑", breadCrumbList, parentDto, newDto);
        if (newDto) {
          breadCrumbList.push(newDto);
          // routeStore.storeRouteNodeList(breadCrumbList, false);
          emits("breadCrumbChange", breadCrumbList);
        }
      }
      switch (type) {
        case "project":
          store.selectLeft(dto?.item?.rid as any);
          store.changeRoute();
          break;
        case "model":
          store.selectLeft("project");
          store.changeRoute();
          break;
        case "catalog":
          store.selectLeft("catalog");
          store.changeRoute(null, state.selectItem!.item as any);
          break;
        case "module-sort":
          store.selectLeft(dto?.item?.rid as any);
          const module: any = AccountHelper.findSpecifiedTypeData(
            "module",
            route.params.key as string
          );
          store.changeRoute(null, module);
          break;
        case "module":
          store.selectLeft("module");
          store.changeRoute(null, {
            rid: dto.item?.rid,
            displayName: dto.item?.name
          } as any);
          break;
        case "group":
          store.selectLeft("dictionaries-field");
          store.changeRoute(null, state.selectItem!.item as any);
          break;
        case "groups":
          store.selectLeft("group");
          store.changeRoute(null, state.selectItem!.item as any);
          break;
        default:
          break;
      }
    }
    state.selectType = type;
    console.log("更新右侧组件", state.selectType, state.batchSelectDatas);
    if (store.moduleBusinessType !== "select")
      store.changeModuleBusinessType("select");
    if (state.batchSelectDatas.length > 1) return;
    getDefaultFormArray();
    if (state.selectType !== "project") {
      AccountHelper.calcFormArrayPropsClass(
        state.selectType,
        dto.item,
        state.formArray,
        state.translateDatas
      );
    }
    getCurrentComponent(false);
  }
}
function onSplitterSizeChange(size: string) {
  state.viewSize = size;
}
function onBatchSelectChange(
  selectedDatas: BaseInfoDto[],
  mode: "ctrl" | "shift" | "click"
) {
  state.batchSelectDatas = selectedDatas;
  if (selectedDatas.length > 1) {
    if (mode === "ctrl") {
      // 找出共同属性
      const firstDto = selectedDatas[0];
      const addDto = selectedDatas[selectedDatas.length - 1];
      console.log(
        "第一个选中,新勾选,formArray",
        firstDto,
        addDto,
        state.formArray,
        selectedDatas
      );
      state.isBatchSelect = true;
      state.bindCompData.isBatchSelect = state.isBatchSelect;
      state.bindCompData.batchSelectDatas = state.batchSelectDatas;
      AccountHelper.filterFormArrayByType(state.selectType, state.formArray, {
        addDto,
        firstDto,
        bindCompData: state.bindCompData,
        selectedDatas
      });
      // 控制一定是选中的第一个字段
      state.bindCompData.info = {
        item: toRaw(firstDto),
        parentIndex: state.parentIndex,
        index: firstDto.index,
        mode: "click"
      };
    } else {
      const firstDto = selectedDatas[0];
      state.isBatchSelect = true;
      state.bindCompData.isBatchSelect = state.isBatchSelect;
      state.bindCompData.batchSelectDatas = state.batchSelectDatas;
      selectedDatas.slice(1).forEach((e: any) => {
        AccountHelper.filterFormArrayByType(state.selectType, state.formArray, {
          addDto: e,
          firstDto,
          bindCompData: state.bindCompData,
          selectedDatas
        });
      });
      state.bindCompData.info = {
        item: toRaw(firstDto),
        parentIndex: state.parentIndex,
        index: firstDto.index,
        mode: "click"
      };
    }
  } else {
    getDefaultFormArray();
    state.isBatchSelect = false;
    state.batchSelectDatas = [];
    state.bindCompData.isBatchSelect = state.isBatchSelect;
    state.bindCompData.batchSelectDatas = state.batchSelectDatas;
    state.bindCompData.formArray = state.formArray;
  }
  console.log("处理后的formArray数据", state.formArray, selectedDatas);
  state.updateTimeStamp = Date.now().toLocaleString();
  console.log("右侧属性刷新", state.bindCompData, currentComp.value);
}
function onDataUpdate(data: any, selectedDatas: BaseInfoDto[]) {
  console.log("数据更新", data, selectedDatas, state.selectItem);
  if (selectedDatas?.length) {
    state.batchSelectDatas = selectedDatas;
    selectedDatas.forEach((e: any) => {
      const targetIndex = state.list.findIndex(r => r.rid === e.rid);
      if (targetIndex !== -1) state.list.splice(targetIndex, 1, klona(e));
    });
    state.list = [...state.list];
  } else {
    if (state.selectItem && data) {
      const targetIndex = state.list.findIndex(r => r.rid === data?.rid);
      if (targetIndex !== -1) state.list.splice(targetIndex, 1, klona(data));
      state.list = [...state.list];
    }
  }
  console.log("onDataUpdate", state.list);
  emits("onUpdate");
  // if (state.activatedType === 'design') {
  //   const updateNodes = [data];
  //   DesignHelper.updateJsonSchemaData(
  //     updateNodes,
  //     state.jsonData.children,
  //     (item: ComponentSchemaDto) => updateNodes.find(e => e.key === item.key)
  //   );
  //   state.jsonData.children = toRaw(state.jsonData.children);
  //   console.log('update后的json', state.curDesignList, state.jsonData);
  // }
}
function onListUpdate(list: BaseInfoDto[], batchSelectDatas: BaseInfoDto[]) {
  // state.bindCompData = {};
  console.log("onListUpdate");
  if (
    !["field", "fill", "link", "query", "permission", "language"].includes(
      state.selectType as ActivatedModuleType
    )
  ) {
    console.log("列表更新onListUpdate", state.selectType);
    emits("onUpdate");
  }
  emits("breadCrumbChange");
  if (!isNil(batchSelectDatas)) {
    state.batchSelectDatas = batchSelectDatas;
    state.isBatchSelect = batchSelectDatas.length > 1 ? true : false;
    state.bindCompData.isBatchSelect = state.isBatchSelect;
    state.bindCompData.batchSelectDatas = state.batchSelectDatas;
    state.bindCompData = { ...state.bindCompData };
  }
  updateList(true);
}
onUnmounted(() => {
  console.log("FLQ销毁!!!!!!!!!!!!!");
  // 清空所有响应式大对象引用，帮助GC回收
  state.list = [];
  state.bindCompData = {};
  state.formArray = {};
  state.batchSelectDatas = [];
  state.selectItem = null;
  // 手动释放当前组件实例引用，避免闭包残留
  currentComp.value = null;
  stop();
  // removeGuard.value?.(); // 必须清理
});
</script>
<style scoped lang="less">
.splitter {
  // height: 93vh;
  // new-design:5
  height: 100%;
  .pane-content {
    height: 100%;
    // padding-top: 10px;
    position: relative;
  }
}
.assistant-replaces-properties {
  > :deep(.splitter-pane-left) {
    width: 100% !important;
    flex: 1 !important;
  }
  > :deep(.splitter-pane-right),
  > :deep(.splitter-bar) {
    display: none;
  }
}
</style>
