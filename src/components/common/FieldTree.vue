<template>
  <div v-if="state.open">
    <a-modal
      ref="modalRef"
      width="50vw"
      title="字段选择"
      v-model:open="state.open"
      :destroy-on-close="true"
      :wrap-style="{ overflow: 'hidden' }"
      :okButtonProps="{
        disabled:
          (!state.isMultipleSelect && !state.selectItem) ||
          (state.isMultipleSelect && !state.checkedDatas.length)
      }"
      @ok="handleOk"
      @cancel="handleCancel"
    >
      <div v-if="state.isMultipleSelect">
        <a-checkbox
          v-model:checked="state.isMultipleSelect"
          style="border: none"
          >启用多选</a-checkbox
        >
      </div>
      <div v-if="state.isMultipleSelect" class="m-l-11">
        <span>所选字段：</span>
        <template v-for="item in state.checkedDatas" :key="item.rid">
          <a-tag color="green" closable @close="removeCheckData(item)">{{
            item.fullName
          }}</a-tag>
        </template>
      </div>
      <Splitter
        class="splitter-border"
        size="41.5%"
        minLeft="20%"
        minRight="15%"
        :collapsible="true"
        collapseDirection="before"
        splitBarSize="2px"
        style="height: 400px"
      >
        <template #left>
          <div class="pane-content">
            <a-tree
              :tree-data="state.treeData"
              :expanded-keys="state.expandedKeys"
              :selected-keys="state.selectedKeys"
              show-icon
              @select="handleTreeNodeSelect"
              @expand="onExpand"
            >
              <template #icon="{ key, selected }">
                <CalendarOutlined />
              </template>
            </a-tree>
          </div>
        </template>
        <template #right>
          <div style="height: 100%; overflow: hidden; position: relative">
            <div class="search-input">
              <a-input
                v-model:value="state.searchField"
                placeholder="快速搜索..."
                :bordered="false"
                allow-clear
                @change="handleFieldFilter"
              ></a-input>
            </div>
            <div class="field-tree-list">
              <div
                class="field-tree-item"
                v-for="(item, index) in state.filterFieldList"
                :key="item.rid"
                :class="{
                  select: state.selectItem?.rid === item.rid
                }"
                @click="onSelectItemChange(item, index)"
                @dblclick="handleOk('dbClick')"
                @mouseenter="handleMouseOver(item, index)"
                @mouseleave="handleMouseLeave(item, index)"
              >
                <CustomIcon
                  class="custom-icon"
                  :name="getFieldIcon(item)"
                  :size="28"
                ></CustomIcon>
                <a-checkbox
                  v-if="state.isMultipleSelect"
                  style="
                    border: none;
                    position: absolute;
                    top: -5px;
                    right: -12px;
                  "
                  :checked="item.checked"
                  @change="handleCheckboxChange($event, item)"
                ></a-checkbox>
                <div class="caption">{{ item.name }}</div>
              </div>
            </div>
          </div>
        </template>
      </Splitter>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import Splitter from "@/components/common/Splitter.vue";
import {
  ref,
  reactive,
  toRaw,
  onMounted,
  watchEffect,
  h,
  onUnmounted,
  watch,
  computed
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal, theme } from 'ant-design-vue';
import { CalendarOutlined, SearchOutlined } from '@ant-design/icons-vue';
import { AccountHelper } from '@/utils/account-helper';
import {
  AccountDto,
  BaseInfoDto,
  CatalogModuleInfoDto,
  FieldTreeMultipleSelectDto,
  FieldTreeSelectDto,
  GroupInfoDto,
  ModuleInfoDto,
  TreeNodeDto
} from '@/model/account-model';
import { FieldInfoDto } from '@/model/account-model';
import { klona } from 'klona';
import { WithNil } from '@/model/basic-model';
import { BasicDataType } from '@/model/properties-model';
import { GroupDefaultSystemFields } from '@/model/const/tree';
import { uuid } from '@/utils/uuid';
import { SystemTreeChildrenDatas } from '@/model/const/sys_tree';
import { useAppStore } from '@/store/modules/app';
import { getFieldIcon, calcFillColorOnly } from '@/model/const/tree';
import { isNil } from 'lodash-es';

defineOptions({ name: 'FieldTree' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const props = defineProps({
  isShowModal: {
    type: Boolean,
    default: false
  },
  isMultiple: {
    type: Boolean,
    default: false
  },
  type: {
    type: String,
    default: ''
  },
  // 只展示指定模块下的子表，传入name的string集合再查找对应的模块
  specifyModules: {
    type: Array<string>,
    default: []
  },
  allowDataType: null,
  specifyConcatCurrent: {
    type: Boolean,
    default: false
  },
  rootNodeType: {
    type: Array<string>,
    default: []
  }, // dictionaries, space, system
  params: Object,
  canSelectTable: {
    type: Boolean,
    default: false
  },
  // 是否显示子表节点并挂载
  isShowChildTable: {
    type: Boolean,
    default: true
  },
  // 是否显示系统字段
  needSysFields: {
    type: Boolean,
    default: true
  },
  curModule: {
    type: Object,
    default: {}
  },
  nodeKey: String
});
const emits = defineEmits(['onCloseModal', 'onSave']);
const state = reactive<{
  open: boolean;
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  expandedKeys: string[];
  selectedKeys: string[];
  treeData: TreeNodeDto[];
  fieldList: BaseInfoDto[];
  filterFieldList: BaseInfoDto[];
  isTableField: boolean;
  parentData: WithNil<BaseInfoDto>;
  selectItem: WithNil<BaseInfoDto>;
  fieldDOMList: any;
  inputParams: WithNil<FieldTreeSelectDto>;
  searchField: WithNil<string>;
  isMultipleSelect: boolean;
  checkedDatas: FieldTreeMultipleSelectDto[];
}>({
  open: false,
  projectInfo: null,
  curModule: null,
  expandedKeys: [],
  selectedKeys: [],
  treeData: [],
  fieldList: [],
  filterFieldList: [],
  isTableField: false,
  parentData: null,
  selectItem: null,
  fieldDOMList: [],
  inputParams: null,
  searchField: null,
  isMultipleSelect: false,
  checkedDatas: []
});
const timer = ref();
const themeBtn = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);
const sysFields = computed(() => {
  return GroupDefaultSystemFields.map(e => {
    const dto = FieldInfoDto.create();
    dto.name = dto.caption = e.key;
    dto.rid = uuid();
    return dto;
  });
});
const onUpdateFieldDOMList = () => {
  setTimeout(() => {
    state.fieldDOMList = document.getElementsByClassName('field-tree-item');
    Array.prototype.forEach.call(state.fieldDOMList, e => {
      e.style.fill = app.darkMode === 'light' ? '#333333' : '#e8e5df';
      e.style.color = app.darkMode === 'light' ? '#272827' : '#e8e5df';
      e.style.backgroundColor = 'inherit';
    });
    state.filterFieldList.forEach((e, i) => {
      e.fillColor = calcFillColorOnly(e);
      state.fieldDOMList[i].style.fill = e.fillColor;
    });
    if (
      state.selectItem &&
      state.filterFieldList.find(l => l.rid === state.selectItem?.rid)
    ) {
      state.fieldDOMList[state.selectItem.index].style.fill = calcFillColorOnly(
        state.selectItem
      );
      state.fieldDOMList[state.selectItem.index].style.color =
        app.darkMode === 'light' ? '#272827' : '#e8e5df';
      state.fieldDOMList[state.selectItem.index].style.backgroundColor =
        app.darkMode === 'light' ? '#dbdfe3' : '#252F3D';
      state.selectItem.fillColor = calcFillColorOnly(state.selectItem);
    }
  }, 50);
};
onMounted(() => {
  themeBtn.value = document.getElementById('theme-button');
  themeBtn.value?.addEventListener('click', themeChangeListener);
});
watch(
  () => props.isShowModal,
  (currentValue, prevValue) => {
    console.log('watch监听props.isShowModal变化', currentValue, prevValue);
    if (currentValue !== null) {
      state.open = currentValue;
    }
    if (state.open) {
      state.inputParams = props.params as FieldTreeSelectDto;
      initTreeData();
    }
  },
  {
    immediate: true
  }
);
watchEffect(() => {
  // state.open = props.isShowModal;
  // state.inputParams = props.params as FieldTreeSelectDto;
  // if (state.open) {
  //   initTreeData();
  // }
  state.isMultipleSelect = props.isMultiple;
  setTimeout(() => {
    AccountHelper.dragModalTitleListener();
  }, 100);
});
const themeChangeListener = () => {
  if (!state.fieldDOMList?.length) return;
  onUpdateFieldDOMList();
};
const onExpand = (keys: string[]) => {
  state.expandedKeys = keys;
};
const handleMouseOver = (item: BaseInfoDto, index: number) => {
  if (!state.fieldDOMList[index] || item?.rid === state.selectItem?.rid) return;
  state.fieldDOMList[index].style.backgroundColor =
    app.darkMode === 'light' ? '#e8eaec' : '#262b32';
};
const handleMouseLeave = (item: BaseInfoDto, index: number) => {
  if (!state.fieldDOMList[index] || item?.rid === state.selectItem?.rid) return;
  state.fieldDOMList[index].style.backgroundColor = 'inherit';
  state.fieldDOMList[index].style.fill = calcFillColorOnly(item);
  state.fieldDOMList[index].style.color =
    app.darkMode === 'light' ? '#272827' : '#e8e5df';
  item.fillColor = state.fieldDOMList[index].style.fill;
};
const debounceFn = (value: any, delay: number) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    state.filterFieldList = state.fieldList.filter(
      e => e.name.indexOf(value) !== -1
    );
    onUpdateFieldDOMList();
  }, delay);
};
function initTreeData() {
  state.parentData = null;
  state.selectItem = null;
  state.filterFieldList = state.fieldList = [];
  if (props.curModule?.module) {
    state.curModule = klona(props.curModule) as CatalogModuleInfoDto;
  } else {
    switch (store.moduleBusinessType) {
      case 'select':
        if (store.curModule && store.curModule.module) {
          state.curModule = klona(store.curModule);
        }
        break;
      case 'verify':
        if (store.verifyModule?.module) {
          state.curModule = klona(store.verifyModule) as CatalogModuleInfoDto;
        }
        break;
      case 'search':
        if (store.searchModule?.module) {
          state.curModule = klona(store.searchModule) as CatalogModuleInfoDto;
        }
        break;
      default:
        if (store.curModule && store.curModule.module) {
          state.curModule = klona(store.curModule);
        }
        break;
    }
  }
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  if (!projectInfo.value || !state.curModule) return;
  console.log('FieldTree---获取传入数据', props);
  if (props.type === 'dynamic') {
    if (props.specifyModules.length) {
      let temp: TreeNodeDto[] = [];
      props.specifyModules.forEach((name: string) => {
        const dto = AccountHelper.findNodeDataByPoint(
          name,
          projectInfo.value,
          true
        );
        if (dto && !temp.find(e => e.key === dto.key)) {
          temp.push(dto);
        }
      });
      console.log('指定模块树集合', temp);
      state.treeData = temp;
      if (props.specifyConcatCurrent) {
        const curModuleTreeData = handleCurrentModuleNodes(sysFields.value);
        if (
          curModuleTreeData &&
          !temp.find(e => e.key === curModuleTreeData.key)
        ) {
          state.treeData.unshift(curModuleTreeData);
        }
      }
      state.expandedKeys = state.treeData.map(e => e.key);
    } else {
      state.treeData = [];
    }
  } else if (props.allowDataType && props.type !== 'dynamic') {
    const onlyImage =
      props.allowDataType.length === 1 && props.allowDataType[0] === 'dtImage';
    const isShow = props.allowDataType.length === 0 || onlyImage;
    state.treeData = AccountHelper.initFieldTreeData(
      {
        dictionaries: klona(projectInfo.value.dictionaries),
        catalogs: klona(projectInfo.value.catalogs)
      } as AccountDto,
      (dto: TreeNodeDto) => {
        dto.customData.filter_fields =
          props.allowDataType.length > 0
            ? dto.customData.fields.filter((e: FieldInfoDto) =>
                props.allowDataType?.includes(e.data?.data_type)
              )
            : dto.customData.fields?.length
              ? [...sysFields.value, ...dto.customData.fields]
              : [...sysFields.value];
        return dto;
      },
      props.rootNodeType.includes('dictionaries'),
      props.rootNodeType.includes('space'),
      props.rootNodeType.includes('system'),
      props.allowDataType
    );
    state.expandedKeys =
      props.rootNodeType.length > 1 ? [] : [props.rootNodeType[0]];
    const targetNode = AccountHelper.findNodeDataByPoint(
      props.nodeKey as string,
      projectInfo.value,
      true
    );
    if (targetNode) {
      if (!isNil(targetNode.parentIndex)) {
        state.expandedKeys = [
          targetNode?.parent?.key as string,
          state.treeData[1].children?.[targetNode.parentIndex]?.key,
          targetNode.key
        ];
      } else {
        state.expandedKeys = [targetNode?.parent?.key as string];
      }
      handleTreeNodeSelect([targetNode.key], {
        node: targetNode
      });
    }
    console.log(
      '是否存在',
      props.nodeKey,
      state.treeData,
      targetNode,
      state.expandedKeys
    );
  } else {
    state.treeData = [];
    const curModuleTreeData = handleCurrentModuleNodes(sysFields.value);
    if (curModuleTreeData) {
      state.treeData.push(curModuleTreeData);
      state.expandedKeys = [
        curModuleTreeData.key,
        ...curModuleTreeData.children.map(e => e.key)
      ];
      // const targetNode = AccountHelper.findNodeDataByPoint(
      //   props.nodeKey as string,
      //   projectInfo.value,
      //   true
      // );
      // if (targetNode) {
      //   state.selectedKeys = [];
      //   console.log('指定模块数据', targetNode, curModuleTreeData);
      //   handleTreeNodeSelect(state.selectedKeys, {
      //     node: targetNode
      //   });
      // }
    }
  }
  if (
    !state.isMultipleSelect &&
    state.inputParams &&
    findTargetTreeNode(state.inputParams?.node?.key as string, state.treeData)
  ) {
    state.expandedKeys = state.expandedKeys.length
      ? state.expandedKeys
      : state.inputParams.expandedKeys || [];
    state.selectedKeys = [state.inputParams.node.key as string];
    state.selectItem = state.inputParams.item;
    handleTreeNodeSelect(state.selectedKeys, {
      node: state.inputParams.node
    });
  } else if (props.isMultiple && props.params?.length) {
    state.checkedDatas = props.params as FieldTreeMultipleSelectDto[];
  }
  console.log(
    '处理后的字段树',
    state.treeData,
    state.inputParams,
    state.expandedKeys
  );
  onUpdateFieldDOMList();
}
/** 返回当前模块下的字段列表 */
function handleCurrentModuleNodes(
  sysFields: FieldInfoDto[]
): WithNil<TreeNodeDto> {
  if (!state.curModule || !state.curModule.module || !projectInfo.value)
    return null;
  const rootNode = AccountHelper.transferTreeNode(
    projectInfo.value.catalogs[state.curModule.catalogIndex]
  );
  const curModuleData = AccountHelper.transferTreeNode(state.curModule.module);
  if (props.isShowChildTable) {
    curModuleData.children = state.curModule.module.groups
      .filter(g => g.is_table)
      .map(e => {
        const dto = AccountHelper.transferTreeNode(e);
        dto.customData.filter_fields = [...sysFields, ...dto.customData.fields];
        return dto;
      });
  }
  rootNode.children = [curModuleData];
  return rootNode;
}
function findTargetTreeNode(key: string, list: TreeNodeDto[]) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].key === key) {
      return list[i];
    }
    if (list[i].children && list[i].children?.length) {
      // 如果子数组中找到
      const found: any = findTargetTreeNode(key, list[i].children);
      if (found) return found;
    }
  }
  return null;
}
function handleTreeNodeSelect(selectedKeys: string[], event: any) {
  console.log('选中树节点', selectedKeys, event);
  state.selectedKeys = selectedKeys;
  state.parentData = event.node;
  if (event.node?.parent?.key === 'system') {
    const sysList = SystemTreeChildrenDatas[event.node.key];
    state.fieldList = sysList.map((e: any) => {
      const dto = FieldInfoDto.create();
      dto.rid = e.rid;
      dto.name = dto.caption = e.name;
      return dto;
    });
  } else if (
    event.node?.children?.length ||
    event.node?.customData?.groups?.length
  ) {
    let isTableData: BaseInfoDto[] = [];
    let isNotTableData: BaseInfoDto[] = [];
    if (event.node?.customData?.groups?.length) {
      event.node.customData.groups.forEach((e: BaseInfoDto) => {
        if (e.is_table) {
          isTableData.push(e);
        } else {
          isNotTableData.push(e);
        }
      });
      state.fieldList = AccountHelper.getIsNotTableFieldsList(
        event.node.key,
        projectInfo.value,
        (props.allowDataType as string[]) || [],
        props.needSysFields
      );
      if (props.canSelectTable) {
        state.fieldList = [
          ...isNotTableData,
          ...isTableData,
          ...state.fieldList
        ];
      }
    } else {
      // 说明是选中的菜单而不是模块，且只需要使用当前模块即可
      state.fieldList = props.canSelectTable
        ? props.specifyModules.map((name: string) => {
            const dto = event.node.customData?.modules?.find(
              (e: ModuleInfoDto) => e.name === name
            );
            dto.data_type = 'module';
            return dto;
          })
        : [];
    }
    state.isTableField = false;
  } else {
    state.isTableField =
      !event.node?.children?.length &&
      event.node?.parent?.key !== 'dictionaries';
    state.fieldList =
      event.node.customData?.filter_fields ||
      event.node.customData?.fields?.length
        ? [...sysFields.value, ...event.node.customData.fields]
        : [];
  }
  state.filterFieldList = state.fieldList;
  console.log('字段列表', state.fieldList);
  onUpdateFieldDOMList();
}
function onSelectItemChange(item: BaseInfoDto, index: number) {
  if (
    state.selectItem &&
    state.fieldList.find(l => l.rid === state.selectItem?.rid)
  ) {
    const dom: any =
      document.getElementsByClassName('field-tree-item')[
        state.selectItem.index
      ];
    if (dom) {
      dom.style.fill = calcFillColorOnly(item);
      dom.style.color = app.darkMode === 'light' ? '#272827' : '#e8e5df';
      dom.style.backgroundColor = 'inherit';
      state.selectItem.fillColor = dom.style.fill;
    }
  }
  console.log('选中数据项', state.fieldList);
  state.selectItem = item;
  state.selectItem.index = state.fieldList.findIndex(e => e.rid === item.rid);
  state.fieldDOMList[index].style.backgroundColor =
    app.darkMode === 'light' ? '#dbdfe3' : '#252F3D';
}
function handleFieldFilter(e: any) {
  debounceFn(e.target?.value, 300);
}
function handleCheckboxChange(event: any, f: BaseInfoDto) {
  event.stopPropagation();
  event.preventDefault();
  f.checked = event.target.checked;
  console.log('触发勾选', f, event);
  if (f.checked) {
    if (!state.checkedDatas.find(e => e.rid === f.rid)) {
      const fullName = state.isTableField
        ? `${state.curModule?.module?.name}.${state.parentData?.title}.${f.name}`
        : `${state.curModule?.module?.name}.${f.name}`;
      state.checkedDatas.push(
        new FieldTreeMultipleSelectDto(
          f.rid,
          f.name,
          fullName,
          state.isTableField ? 'child' : 'main'
        )
      );
    }
  } else {
    state.checkedDatas = state.checkedDatas.filter(e => e.rid !== f.rid);
  }
}
function removeCheckData(item: FieldTreeMultipleSelectDto) {
  // if(item.type === 'main') {
  //   state.projectInfo?.catalogs.
  // }
  state.checkedDatas = state.checkedDatas?.filter(e => e.rid !== item?.rid);
}
function removeTempFilterFields(obj: any) {
  if (!obj || typeof obj !== 'object') return;
  // 删除当前对象的filter_fields属性
  delete obj.customData?.filter_fields;
}
function handleOk(type?: string) {
  let dto = null;
  if (state.isMultipleSelect) {
    dto = {
      isMultiple: true,
      checkedDatas: state.checkedDatas
    };
  } else {
    dto = {
      node: state.parentData,
      item: state.selectItem,
      isTableField: state.isTableField,
      expandedKeys: state.expandedKeys
    };
  }
  if (state.isMultipleSelect && type === 'dbClick') return;
  if (dto.item) removeTempFilterFields(dto.node);
  emits('onSave', toRaw(dto));
  handleCancel();
}
function handleCancel() {
  emits('onCloseModal');
}
onUnmounted(() => {
  clearTimeout(timer.value);
  state.projectInfo = null;
  state.fieldDOMList = null;
  themeBtn.value?.removeEventListener('click', themeChangeListener);
  themeBtn.value = null;
  console.log('字段树组件销毁');
});
</script>
<style scoped lang="less">
.slide-fade-enter-active {
  transition: all 0.3s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.8s cubic-bezier(1, 0.5, 0.8, 1);
}

.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateX(20px);
  opacity: 0;
}
:deep(.splitter-pane) {
  overflow: auto;
  padding: 16px 0;
}
:deep(.ant-tree) {
  background-color: transparent;
}
.splitter-border {
  // border: 1px solid #dfe1e6;
}
.pane-content {
  padding: 0 12px;
}
.search-input {
  display: flex;
  justify-content: center;
  position: absolute;
  top: 0;
  right: 0;
  width: 95%;
  padding: 10px;
}
.field-tree-list {
  height: 100%;
  overflow: auto;
  display: flex;
  align-content: flex-start;
  flex-wrap: wrap;
  padding: 8px;
  margin-top: 28px;
  .field-tree-item {
    width: 80px;
    height: 80px;
    position: relative;
    border-radius: 4px;
    text-align: center;
    padding: 5px;
    margin: 2px;
    cursor: pointer;
    // &:hover {
    //   background: #262b32;
    // }
    // &.select {
    //   background: #262b32;
    // }
    .caption {
      overflow: hidden;
      text-overflow: ellipsis;
      // white-space: nowrap;
      word-break: break-all;
      line-height: 20px !important;
    }
  }
}
</style>
