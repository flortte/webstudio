<template>
  <div ref="treeWrapRef">
    <a-tree
      class="menu-tree"
      v-model:expandedKeys="state.expandedKeys"
      v-model:selectedKeys="state.selectedKeys"
      :tree-data="state.treeData"
      blockNode
      showIcon
      @select="handleTreeNodeSelect"
    >
      <template #switcherIcon="{ switcherCls, inherit }"
        ><down-outlined
          :class="switcherCls"
          :style="{ color: inherit ? '#2b85e4' : 'inherit' }"
      /></template>
      <template #icon="{ prefixCls, inherit }">
        <CustomIcon
          :name="prefixCls"
          :fillColor="
            inherit
              ? '#2b85e4'
              : app.darkMode === 'light'
              ? '#333333'
              : '#e8e5df'
          "
        ></CustomIcon>
      </template>
      <template #title="{ title, inherit }">
        <span
          :style="{
            color: inherit
              ? '#2b85e4'
              : app.darkMode === 'light'
              ? '#252f3d'
              : '#ffffff'
          }"
          >{{ title }}</span
        >
      </template>
    </a-tree>
  </div>
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  onMounted,
  watchEffect,
  watch,
  toRaw,
  onUnmounted,
  computed,
  nextTick
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { DownOutlined } from '@ant-design/icons-vue';
import { WithNil } from '@/model/basic-model';
import { AccountDto, BaseInfoDto, CatalogInfoDto } from '@/model/account-model';
import { klona } from 'klona';
import { DataNode } from 'ant-design-vue/es/tree';
import { AccountHelper } from '@/utils/account-helper';
import { useRoutePageStoreWithOut } from '@/store/modules/route';
import { useAppStore } from '@/store/modules/app';
import { theme } from 'ant-design-vue';

defineOptions({ name: 'TreeMenu' });

const props = defineProps({
  refreshSign: {
    type: String,
    default: ''
  },
  clearBreadCrumb: Boolean
});
const app = useAppStore();
const { useToken } = theme;
const store = useAccountListStoreWithOut();
const routeStore = useRoutePageStoreWithOut();
const route = useRoute();
const router = useRouter();
const emits = defineEmits(['select', 'onNodeCustomDataChange']);
const treeWrapRef = ref<HTMLElement | null>(null);
let isInternalTreeClick = false;
defineExpose({
  initTreeData
});
const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  treeData: DataNode[];
  expandedKeys: string[];
  selectedKeys: string[];
  lastClickTime: any;
  nodeCustomData: any;
  breadCrumbList: any[];
}>({
  projectInfo: null,
  treeData: [],
  expandedKeys: ['space', 'model', 'project'],
  selectedKeys: [],
  lastClickTime: null,
  nodeCustomData: null,
  breadCrumbList: []
});
const timer = ref();
const routeTimer = ref();
const themeBtn = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  //console.log('onMounted')
  console.log('监听activatedRoute触发');
  themeBtn.value = document.getElementById('theme-button');
  themeBtn.value?.addEventListener('click', (event: any) => {
    initTreeData();
  });
  setTimeout(() => {
    initTreeData();
  }, 50);
  activatedRouteChange(null, true);
});

router.beforeEach((to, from) => {
  console.log('TreeMenu全局路由变化:', from.path, '→', to.path, to);
  const invisibleNode = () => {
    if (
      state.treeData &&
      state.treeData[0] &&
      state.treeData[0].children?.length
    ) {
      const node = state.treeData[0]?.children[0]?.children?.find(
        e => e.key === from.name && ['search', 'check'].includes(from.name)
      );
      if (node)
        node.style = {
          display: 'none'
        };
    }
  };
  if (to.name === 'search' || to.name === 'check') {
    if (from.name === 'search' || from.name === 'check') {
      invisibleNode();
    }
    insertSearchNode(to.name);
  } else {
    invisibleNode();
  }
  console.log('TreeMenu树:', state.treeData);
  activatedRouteChange(to.params?.key as string, false);
  return true; // 必须返回 true 或调用 next()
});
const calcSubMenuIcon = (item: CatalogInfoDto) => {
  if (state.expandedKeys.includes(item?.rid)) {
    return 'folderOpen-copy-copy';
  } else {
    return 'a-24gl-folder-copy';
  }
};
const getMenuItemStyle = (item: BaseInfoDto) => {
  return {
    color: item?.inherit_from_parent
      ? 'rgb(221 255 92)'
      : app.darkMode === 'light'
      ? 'inherit'
      : 'rgba(255, 255, 255, 0.7)',
    fill: item?.inherit_from_parent
      ? 'rgb(221 255 92)'
      : app.darkMode === 'light'
      ? 'inherit'
      : 'rgba(255, 255, 255, 0.7)'
  };
};
watch(
  () => props.refreshSign,
  (newVal, oldVal) => {
    console.log('检测到数据更新，刷新树', newVal, oldVal);
    // state.breadCrumbList = [];
    // if (
    //   newVal &&
    //   oldVal &&
    //   Number(newVal.replace(/,/g, '')) - Number(oldVal.replace(/,/g, '')) > 1000
    // ) {
    initTreeData();
    activatedRouteChange(null, true);
    // }
  }
);
watch(
  () => props.clearBreadCrumb,
  (_val, oldVal) => {
    state.breadCrumbList = [];
    console.log('TreeMenu清空面包屑');
  }
);
watchEffect(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
});
function initTreeData() {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  console.log('初始化树获取账套信息', store, projectInfo.value);
  if (!projectInfo.value) {
    state.treeData = [
      {
        key: 'model',
        title: '业务模型',
        prefixCls: 'models-copy'
      }
    ];
    return;
  }
  const root: DataNode = {
    key: 'model',
    title: '业务模型',
    prefixCls: app.darkMode === 'light' ? 'models' : 'models-copy',
    children: [
      {
        key: 'project',
        title: projectInfo.value.name,
        prefixCls: 'DMODEL',
        children: [
          {
            key: 'dictionaries',
            title: '业务字典',
            prefixCls:
              app.darkMode === 'light' ? 'benshubook122' : 'benshubook122-copy',
            children: projectInfo.value.dictionaries.map(e => {
              return {
                key: e.rid,
                title: e.name,
                prefixCls: e?.inherit_from_parent
                  ? 'shujuzidian'
                  : app.darkMode === 'light'
                  ? 'shujuzidian'
                  : 'shujuzidian-copy',
                inherit: e?.inherit_from_parent
              };
            })
          },
          {
            key: 'space',
            title: '业务空间',
            prefixCls:
              app.darkMode === 'light'
                ? 'shikong-kongjianxuanzhong'
                : 'shikong-kongjianxuanzhong-copy',
            children: projectInfo.value.catalogs.map(e => {
              return {
                key: e.rid,
                title: e.name,
                prefixCls: e?.inherit_from_parent
                  ? 'a-24gl-folder'
                  : app.darkMode === 'light'
                  ? 'a-24gl-folder'
                  : 'a-24gl-folder-copy',
                inherit: e?.inherit_from_parent,
                children: e.modules.map(mo => {
                  return {
                    key: mo.rid,
                    title: mo.name,
                    prefixCls: mo?.inherit_from_parent
                      ? 'wj-wj-1'
                      : app.darkMode === 'light'
                      ? 'wj-wj-1'
                      : 'wj-wj-1-transpant',
                    inherit: mo?.inherit_from_parent,
                    style: getMenuItemStyle(mo),
                    children: [
                      {
                        key: 'groups' + mo?.rid,
                        title: '字段集',
                        prefixCls:
                          app.darkMode === 'light'
                            ? 'shujukupeizhi'
                            : 'shujukupeizhi-copy',
                        children: mo.groups.map((g, i) => {
                          return {
                            key: g.rid,
                            title: g.name,
                            inherit: g?.inherit_from_parent,
                            prefixCls: g?.inherit_from_parent
                              ? 'double_coin'
                              : app.darkMode === 'light'
                              ? 'double_coin'
                              : 'double_coin-copy'
                          };
                        })
                      },
                      {
                        key: 'fill' + mo?.rid,
                        title: '数据填充',
                        prefixCls: 'md-color-fill'
                      },
                      {
                        key: 'link' + mo?.rid,
                        title: '数据链接',
                        prefixCls: 'md-link'
                      },
                      {
                        key: 'query' + mo?.rid,
                        title: '数据查询',
                        prefixCls: 'md-search'
                      }
                    ]
                  };
                })
              };
            })
          },
          {
            key: 'permission',
            title: '权限',
            prefixCls: app.darkMode === 'light' ? 'authority' : 'authority-copy'
          },
          {
            key: 'language',
            title: '语言资源',
            prefixCls: app.darkMode === 'light' ? 'abc' : 'abc-copy'
          },
          {
            key: 'search',
            title: '搜索结果',
            prefixCls:
              app.darkMode === 'light' ? 'md-search' : 'md-search-copy',
            style: {
              display: 'none'
            }
          },
          {
            key: 'check',
            title: '校验结果',
            prefixCls:
              app.darkMode === 'light' ? 'md-search' : 'md-search-copy',
            style: {
              display: 'none'
            }
          }
        ]
      }
    ]
  };
  state.treeData = [root];
  if (route.name === 'search' || route.name === 'check') {
    insertSearchNode(route.name);
  } else {
    if (
      state.treeData &&
      state.treeData[0] &&
      state.treeData[0].children?.length
    ) {
      const node = state.treeData[0]?.children[0]?.children?.find(
        e => e.key === route.name && ['search', 'check'].includes(route.name)
      );
      if (node)
        node.style = {
          display: 'none'
        };
    }
  }
  console.log(
    '菜单树数据',
    state.treeData,
    store.activatedRoute,
    route.params.key,
    state.breadCrumbList
  );
  const findTargetNode = (
    data: DataNode[],
    parentData: DataNode,
    targetNodeList: DataNode[],
    targetKey: string,
    isFind = false
  ) => {
    data.forEach(e => {
      e.parent = parentData;
      if (e.key === targetKey) {
        targetNodeList.push(toRaw(e));
        isFind = true;
      }
      if (!isFind && e.children?.length) {
        findTargetNode(e.children, e, targetNodeList, targetKey, isFind);
      }
    });
  };
  const getBreadCrumbList = (data: any, list: any[]) => {
    if (data?.hasOwnProperty('parent') && data.parent) {
      getBreadCrumbList(data.parent, list);
    }
    // 最后处理当前节点
    if (data) {
      delete data?.parent;
      list.push(data);
    }
  };
  if (
    (route.params.key || ['model', 'project'].includes(store.activatedRoute)) &&
    !state.breadCrumbList.length
  ) {
    let targetNodeList: DataNode[] = [];
    let breadCrumbList: any[] = [];
    let isFind = false;
    findTargetNode(
      klona(state.treeData),
      klona(state.treeData[0]),
      targetNodeList,
      ['groups', 'fill', 'link', 'query'].includes(store.activatedRoute)
        ? store.activatedRoute + route.params.key
        : (route.params.key as string) || store.activatedRoute,
      isFind
    );
    getBreadCrumbList(targetNodeList[0], breadCrumbList);
    console.log('查找到目标节点后生成面包屑', targetNodeList, breadCrumbList);
    state.breadCrumbList =
      breadCrumbList.length > 1 ? breadCrumbList.slice(1) : breadCrumbList;
    emits('select', state.breadCrumbList);
  }
}
function insertSearchNode(type: 'search' | 'check') {
  if (
    state.treeData &&
    state.treeData[0] &&
    state.treeData[0].children?.length &&
    state.treeData[0].children[0].children?.length
  ) {
    const node = state.treeData[0]?.children[0]?.children?.find(
      e => e.key === type
    );
    if (node)
      node.style = {
        display: 'inherit'
      };
    // 自动组装面包屑
    const breadCrumbList = [
      state.treeData[0],
      state.treeData[0].children[0],
      state.treeData[0].children[0].children.find(r => r.key === type)
    ];
    state.breadCrumbList = breadCrumbList;
    emits('select', breadCrumbList);
  }
}
function activatedRouteChange(paramsKey?: WithNil<string>, isRefresh = false) {
  clearTimeout(routeTimer.value);
  const fromInternalTree = isInternalTreeClick;
  isInternalTreeClick = false;
  const delay = !isRefresh && paramsKey ? 50 : 300;
  // 路由切换自带明确 key 时缩短等待，刷新/初始化保留原 300ms
  routeTimer.value = setTimeout(async () => {
    console.log('自动选中SubMenu', store.activatedRoute);
    switch (store.activatedRoute) {
      case 'model':
        state.selectedKeys = [store.activatedRoute];
        break;
      case 'dictionaries':
      case 'space':
      case 'project':
      case 'permission':
      case 'language':
        state.selectedKeys = [store.activatedRoute];
        if (isRefresh && store.activatedRoute === 'dictionaries') {
          state.expandedKeys = [
            'space',
            'model',
            'project',
            store.activatedRoute
          ];
        }
        break;
      case 'search':
        state.expandedKeys = ['space', 'model', 'project'];
        state.selectedKeys = ['search'];
        break;
      case 'check':
        state.expandedKeys = ['space', 'model', 'project'];
        state.selectedKeys = ['check'];
        break;
      case 'dictionaries-field':
        state.expandedKeys = [...state.expandedKeys, 'dictionaries'];
        state.selectedKeys = [paramsKey || (route.params.key as string)];
        break;
      case 'module':
        const module: any = AccountHelper.findSpecifiedTypeData(
          'module',
          paramsKey || (route.params.key as string)
        );
        if (isRefresh) {
          state.expandedKeys = [
            ...state.expandedKeys,
            'space',
            module?.parentRid,
            paramsKey || (route.params.key as string)
          ];
        } else {
          state.expandedKeys = [
            ...state.expandedKeys,
            'space',
            module?.parentRid
          ];
        }
        state.selectedKeys = [paramsKey || (route.params.key as string)];
        break;
      case 'catalog':
        state.selectedKeys = [paramsKey || (route.params.key as string)];
        state.expandedKeys = [
          ...state.expandedKeys,
          'space',
          ...(isRefresh ? [paramsKey || (route.params.key as string)] : [])
        ];
        break;
      case 'groups':
      case 'fill':
      case 'link':
      case 'query':
      case 'design':
        const curModule: any = AccountHelper.findSpecifiedTypeData(
          'module',
          paramsKey || (route.params.key as string)
        );
        if (curModule) {
          if (isRefresh) {
            state.expandedKeys = [
              ...state.expandedKeys,
              ...[curModule.parentRid, curModule.rid],
              store.activatedRoute + (paramsKey || route.params.key)
            ];
          } else {
            state.expandedKeys = [
              ...state.expandedKeys,
              ...[curModule.parentRid, curModule.rid]
            ];
          }
        }
        state.selectedKeys = [
          store.activatedRoute + (paramsKey || route.params.key)
        ];
        console.log('TreeMenu触发查找curModule节点', curModule);
        emits('onNodeCustomDataChange', curModule);
        break;
      case 'group':
        // state.nodeCustomData = klona(routeStore.menuTreeNodeCustomData);
        // if (!state.nodeCustomData) {
        state.nodeCustomData = AccountHelper.findSpecifiedTypeData(
          'group',
          paramsKey || (route.params.key as string)
        );
        // }
        if (state.nodeCustomData) {
          state.expandedKeys = [
            ...state.expandedKeys,
            ...[
              'groups' + state.nodeCustomData.parentRid,
              state.nodeCustomData.catalogRid,
              state.nodeCustomData.parentRid
            ]
          ];
        }
        state.selectedKeys = [paramsKey || (route.params.key as string)];
        break;
      default:
        break;
    }
    state.expandedKeys = [...new Set(state.expandedKeys)].filter(Boolean);
    console.log('展开菜单', state.expandedKeys, state.selectedKeys);
    if (!fromInternalTree) {
      nextTick(() => {
        const selectedNode = treeWrapRef.value?.querySelector(
          '.ant-tree-treenode-selected'
        ) as HTMLElement | null;
        selectedNode?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    }
  }, delay);
}
function getParentData(data: any, list: any[]) {
  if (data?.hasOwnProperty('parent') && data.parent) {
    getParentData(data.parent, list);
  }
  // 最后处理当前节点
  if (data.node) {
    // delete data.node.children;
    list.push(data.node);
  }
}
function calcBreadCrumb(e: any) {
  let breadCrumbList: any[] = [];
  getParentData(e.node, breadCrumbList);
  breadCrumbList.push(e.node.dataRef);
  console.log('TreeMenu计算面包屑', e, breadCrumbList);
  state.breadCrumbList = breadCrumbList;
  emits('select', breadCrumbList);
  // 存储嵌套数组数据太消耗性能
  // routeStore.storeRouteNodeList(breadCrumbList?.length ? breadCrumbList : []);
}
function handleTreeNodeSelect(
  selectedKeys: string[],
  e: { selected: boolean; selectedNodes: any; node: any; event: any }
) {
  const currentTime = Date.now(); // 当前时间戳（毫秒）
  const interval = currentTime - state.lastClickTime; // 两次点击的间隔时间
  state.lastClickTime = currentTime; // 更新上一次点击时间

  console.log(`点击间隔时间：${interval} 毫秒`);

  debounceSelect(
    {
      selectedKeys
    },
    e,
    interval > 400 ? 100 : 400
  );
}
const debounceSelect = (data: any, e: any, delay: number) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(async () => {
    if (!e.selected) return;
    let operateKey = data.selectedKeys[0];
    calcBreadCrumb(e);
    isInternalTreeClick = true;
    const res = await AccountHelper.handleRouteChange(operateKey);
    if (!res) isInternalTreeClick = false;
    console.log('选中树节点', res, e.node);
    if (res && e.node?.customData) {
      const { fields, ...restData } = klona(e.node?.customData) || {};
      state.nodeCustomData = restData;
      if (state.nodeCustomData) {
        store.storeMenuTreeNodeCustomData(toRaw(state.nodeCustomData));
        console.log(
          '--------存储nodeCustomData---------',
          state.nodeCustomData
        );
      }
    }
  }, delay);
};
onUnmounted(() => {
  // 兜底清空所有延迟定时器，避免残留回调
  clearTimeout(timer.value);
  clearTimeout(routeTimer.value);
  // 正确传入initTreeData函数引用解绑监听，而不是执行它
  themeBtn.value?.removeEventListener('click', initTreeData);
  // 清空所有大对象引用，帮助GC快速回收
  state.treeData = [];
  state.breadCrumbList = [];
  themeBtn.value = null;
});
</script>
<style scoped lang="less">
:deep(.ant-tree) {
  background-color: transparent;
  // margin: 25px 0;
  overflow: auto;
  // height: calc(100vh - 43px);
  // new-design:6
  height: calc(100vh - 85px);
  scrollbar-width: none;
}
[data-theme='light'] {
  .ant-tree-node-selected {
    background-color: #dbdfe3 !important;
  }
  .ant-tree-treenode {
    padding: 0 0 10px 0;
    color: #252f3d;
  }
}
[data-theme='dark'] {
  .ant-tree-node-selected {
    background-color: #252f3d !important;
  }
  .ant-tree-treenode {
    padding: 0 0 10px 0;
    color: #ffffff;
  }
}
:deep(.ant-tree-iconEle) {
  line-height: 30px !important;
}
:deep(.ant-tree-node-content-wrapper) {
  max-width: 800px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tree-node {
  padding: 4px 8px;
  font-size: 14px;
}
.active-node {
  transform: translateZ(0);
  will-change: transform;
}
</style>
