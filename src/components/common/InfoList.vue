<template>
  <div style="height: 100%">
    <div
      class="head-area"
      :style="{
        backgroundColor: app.darkMode === 'light' ? '#f9f9f9' : 'rgb(53 53 53)',
        borderBottom:
          app.darkMode === 'light'
            ? '1px solid rgb(232, 234, 236)'
            : '1px solid rgb(62, 65, 65)'
      }"
    >
      <div class="display-btn">
        <a-segmented
          size="small"
          :style="{
            backgroundColor:
              app.darkMode === 'light' ? '#f9f9f9' : 'rgb(53 53 53)',
            padding: '4px 0'
          }"
          v-model:value="state.displayMode"
          :options="displayModeData"
          @change="onUpdateFieldDOMList"
        >
          <template #label="{ payload }">
            <div style="padding: 1px 4px" :title="payload.name">
              <BasicIcon :icon="payload.icon"></BasicIcon>
            </div>
          </template>
        </a-segmented>
        <template v-if="canSearch">
          <a-input
            style="flex: 0.9; min-width: 50px; margin: 5px 0"
            v-model:value="state.searchValue"
            placeholder="名称搜索..."
            size="small"
            allow-clear
            @pressEnter="onSearchValue"
          >
            <template #suffix> <SearchOutlined /></template>
          </a-input>
        </template>
      </div>
      <div
        class="add-btn"
        v-if="
          !['project', 'model'].includes(route.name) && type !== 'module-sort'
        "
      >
        <a-space>
          <a-button type="primary" @click="handleAdd">新建</a-button>
          <a-button
            type="primary"
            danger
            @click="batchRemove"
            :disabled="calcBatchBtnDisable()"
            >删除</a-button
          >
          <a-button
            danger
            @click="handleCV('cut')"
            :disabled="calcBatchBtnDisable()"
            >剪切</a-button
          >
          <a-button
            type="primary"
            @click="handleCV('copy')"
            :disabled="calcBatchBtnDisable()"
            >复制</a-button
          >
          <a-button
            :disabled="!['copy', 'cut'].includes(state.copyData?.opType || '')"
            @click="handleCV('paste')"
            >粘贴</a-button
          >
        </a-space>
      </div>
    </div>
    <div
      id="transition-list"
      class="field-info-list"
      :style="{
        marginTop: state.displayMode === 'tiled' ? '0px' : '45px',
        overflowY: state.displayMode === 'tiled' ? 'auto' : 'inherit',
        paddingTop: state.displayMode === 'tiled' ? '10px' : '0px',
        paddingLeft: state.displayMode === 'tiled' ? '5px' : '0px'
      }"
    >
      <template v-if="state.displayMode === 'tiled'" key="tiled">
        <div
          v-for="(item, index) in state.searchList"
          :id="item?.rid"
          :key="item?.rid"
          :title="item?.name"
          :class="{
            'field-item': true,
            temporary: item?.data?.type === 'Temporary',
            select: item?.selected,
            ride: item?.override,
            inherit: item?.inherit_from_parent
          }"
          :style="getCopyItemStyle(item)"
          @mouseenter="handleMouseOver(item, index)"
          @mouseleave="handleMouseLeave(item, index)"
          @click="handleSelect($event, item, index, 'click')"
          @dblclick="handleSelect($event, item, index, 'dbClick')"
        >
          <div class="flex-between">
            <div class="m-l-3 width-78 h-75">
              <div style="margin: 10px 0 0 0">
                <CustomIcon
                  class="custom-icon"
                  :name="calcIcon(item)"
                  :fillColor="item?.fillColor"
                  :size="24"
                ></CustomIcon>
              </div>
              <div class="caption">
                {{ item?.name }}
              </div>
            </div>
          </div>
        </div>
      </template>
      <template v-else key="list">
        <div class="pane-content">
          <div class="title-content">
            <a-row>
              <a-col
                :span="8"
                style="padding-left: 8px; font-size: 15px; font-weight: bold"
                >名称</a-col
              >
              <a-col
                :span="10"
                class="list-title p-r-10"
                style="text-align: left"
                >所在路径</a-col
              >
              <a-col :span="6" class="list-title" style="text-align: left"
                >类别</a-col
              >
            </a-row>
            <a-divider
              :style="{
                border: `1px solid ${
                  app.darkMode === 'light' ? 'rgba(5, 5, 5, 0.06)' : '#3e4141'
                }`,
                margin: '5px 0'
              }"
            />
          </div>
          <div id="main-content" class="main-content">
            <div
              v-for="(item, index) in state.searchList"
              :id="item?.rid"
              :key="item?.rid"
              :title="item?.name"
              class="field-list-item"
              :class="{
                select: item?.selected,
                temporary: item?.data?.type === 'Temporary',
                ride: item?.override,
                inherit: item?.inherit_from_parent
              }"
              :style="getCopyItemStyle(item)"
              @mouseenter="handleMouseOver(item, index)"
              @mouseleave="handleMouseLeave(item, index)"
              @click="handleSelect($event, item, index, 'click')"
              @dblclick="handleSelect($event, item, index, 'dbClick')"
            >
              <a-row>
                <a-col :span="8" style="padding-left: 8px">
                  <div style="display: flex; align-items: center">
                    <div style="margin-right: 5px">
                      <CustomIcon
                        class="custom-icon"
                        :name="calcIcon(item)"
                        :fillColor="item?.fillColor"
                        :size="24"
                      ></CustomIcon>
                    </div>
                    <div class="list-caption">
                      {{ item?.name }}
                    </div>
                  </div>
                </a-col>
                <a-col
                  v-if="!['project', 'module'].includes(route.name as string)"
                  :span="10"
                  class="flex"
                  style="text-align: left"
                >
                  {{ locatedPath }}
                </a-col>
                <a-col
                  v-if="!['project', 'module'].includes(route.name as string)"
                  :span="6"
                  style="text-align: left"
                  >{{ calcDisplayType }}</a-col
                >
              </a-row>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import {
  ref,
  reactive,
  toRefs,
  onMounted,
  watchEffect,
  computed,
  toRaw,
  watch,
  onUnmounted,
  createVNode
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { message, Modal, theme } from "ant-design-vue";
import { SearchOutlined } from "@ant-design/icons-vue";
import { WithNil } from "@/model/basic-model";
import { ActivatedModuleType } from "#/menu";
import {
  BaseInfoDto,
  LinkInfoDto,
  FillInfoDto,
  QueryInfoDto,
  AccountDto,
  AccountCheckMappedTypeDatas,
  CVItemPropsNewDto,
  CatalogInfoDto,
  ModuleInfoDto,
  CatalogModuleInfoDto,
  DictionariesInfoDto,
  FieldInfoDto,
  GroupInfoDto,
  AccountSearchMappedTypeDatas
} from "@/model/account-model";
import { klona } from "klona";
import Sortable, { MultiDrag, clone } from "sortablejs";
import { AccountHelper } from "@/utils/account-helper";
import { useAppStore } from "@/store/modules/app";
import { flattenDeep, isNil, pick } from "lodash-es";
import {
  AccountCheckObjType,
  FieldEditPropertiesDto,
  FieldSearchPropertiesDto,
  MenuOpType
} from "@/model/properties-model";
import {
  getMenuIcon,
  getFieldIcon,
  calcFillColorOnly
} from "@/model/const/tree";
import { displayListModeData } from "@/model/const/menu";

defineOptions({ name: "InfoList" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const props = defineProps({
  info: {
    type: Array,
    default: [],
    required: true
  },
  type: {
    type: String,
    default: "link"
  },
  bigType: {
    type: String,
    default: "groups"
  },
  canSearch: {
    type: Boolean,
    default: false
  },
  parentIndex: Number,
  viewSize: {
    type: String,
    default: ""
  },
  updateDatas: {
    type: Array,
    default: []
  },
  locatedPath: {
    type: String,
    default: ""
  },
  breadCrumb: {
    type: Array,
    default: []
  }
});
const emits = defineEmits([
  "onSelectChange",
  "onBatchSelectChange",
  "onUpdate",
  "onListUpdate"
]);
const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  list: BaseInfoDto[];
  searchList: BaseInfoDto[];
  selectItem: WithNil<BaseInfoDto>;
  closeIconDOMList: any;
  fieldDOMList: any;
  sortableData: WithNil<Sortable>;
  copyData: WithNil<CVItemPropsNewDto>;
  whiteSpaceOpen: boolean;
  triggerField: WithNil<BaseInfoDto>;
  displayMode: "tiled" | "list";
  isMultipleSelect: boolean;
  checkedDatas: BaseInfoDto[];
  listInfo: {
    elementsPerRow: number;
    totalRows: number;
    totalElements: number;
  };
  ctrlPressed: boolean;
  batchSelectDatas: BaseInfoDto[];
  shiftPressed: boolean;
  centerShiftData: WithNil<BaseInfoDto>;
  searchValue: WithNil<string>;
  sortableInstance: any;
  pressedKeys: any;
  curOpType: WithNil<MenuOpType>;
}>({
  projectInfo: null,
  list: [],
  searchList: [],
  selectItem: null,
  closeIconDOMList: [],
  fieldDOMList: [],
  sortableData: null,
  copyData: null,
  whiteSpaceOpen: false,
  triggerField: null,
  displayMode: "tiled", // list
  isMultipleSelect: false,
  checkedDatas: [],
  listInfo: {
    elementsPerRow: 0,
    totalRows: 0,
    totalElements: 0
  },
  ctrlPressed: false,
  batchSelectDatas: [],
  shiftPressed: false,
  centerShiftData: null,
  searchValue: "",
  sortableInstance: null,
  pressedKeys: {},
  curOpType: null
});
const mappedDatas: any = {
  groups: "groups",
  link: "Links",
  fill: "Fills",
  query: "Queries"
};
const timer = ref();
const selectTimer = ref();
const keyTimer = ref();
const setTimer = ref();
const themeBtn = ref();
const displayModeData = ref(displayListModeData);
const checkMappedTypeDatas: any = AccountSearchMappedTypeDatas;
// 自更新标记：自己emit触发的props.info变化，跳过list替换，避免打断对象引用
const selfUpdating = ref(false);

const projectInfo = computed(() => store.accountList[store.accountIndex]);
const calcDisplayType = computed(() => {
  if (props.bigType.includes("dictionaries")) {
    return props.type === "group" ? "字典" : "字典字段";
  } else {
    if (props.type === "groups") {
      return "字段集";
    } else {
      return checkMappedTypeDatas[props.type];
    }
  }
});
const calcIcon = (item: BaseInfoDto) => {
  if (props.type === "field") {
    return getFieldIcon(item);
  } else {
    if (props.type === "project") {
      return getMenuIcon(
        item.rid === "dictionaries" ? ("dictionaries-title" as any) : item.rid
      );
    } else if (props.type === "module-sort") {
      return getMenuIcon(item.rid as any);
    } else if (props.bigType.includes("dictionaries")) {
      return getMenuIcon(
        props.type === "group" ? "dictionaries" : "dictionaries-field"
      );
    } else {
      return getMenuIcon(props.type as any);
    }
  }
};
const calcBatchBtnDisable = () => {
  if (state.batchSelectDatas.length > 1) {
    return false;
  } else {
    if (!state.selectItem) return true;
    else return false;
  }
};
const handleMouseOver = (item: BaseInfoDto, index: number) => {
  if (
    !state.fieldDOMList[index] ||
    (state.batchSelectDatas.length > 1 &&
      state.batchSelectDatas.find(e => e.rid === item.rid)) ||
    item?.rid === state.selectItem?.rid
  )
    return;
  state.fieldDOMList[index].style.backgroundColor =
    app.darkMode === "light" ? "#e8eaec" : "#262b32";
  // console.log('触发鼠标移入', item, app.darkMode);
};
const handleMouseLeave = (item: BaseInfoDto, index: number) => {
  if (
    !state.fieldDOMList[index] ||
    (state.batchSelectDatas.length > 1 &&
      state.batchSelectDatas.find(e => e.rid === item.rid)) ||
    item?.rid === state.selectItem?.rid
  )
    return;
  state.fieldDOMList[index].style.backgroundColor = "inherit";
  // console.log('触发鼠标移出', item, app.darkMode);
};
const sortableFn = () => {
  const res =
    state.displayMode === "tiled"
      ? document.getElementById("transition-list")
      : document.getElementById("main-content");
  if (!res) return;
  if (state.sortableInstance) {
    const currentEl = state.sortableInstance.el;
    if (currentEl === res) {
      // 同一个容器，只更新disabled配置，不重建
      state.sortableInstance.option("disabled", !!state.searchValue);
      return;
    }
    // 容器变了（切换了平铺/列表模式），销毁旧的再建新的
    state.sortableInstance.destroy();
    state.sortableInstance = null;
  }
  state.sortableInstance = new Sortable(res, {
    multiDrag: true,
    selectedClass: "select",
    multiDragKey: "ctrl", // 或'shift'
    disabled: !!state.searchValue,
    onEnd: evt => {
      console.log("批量拖拽事件", evt, state.list, state.selectItem);
      if (evt.oldIndicies?.length > 1) {
        const movedItems = evt.oldIndicies.map(i => state.list[i.index]);
        state.list = state.list.filter(
          e => !evt.oldIndicies.find(r => r.multiDragElement.id === e.rid)
        );
        state.list.splice(evt.newIndicies[0].index, 0, ...movedItems);
        console.log("批量拖拽后list", state.list);
      } else {
        AccountHelper.DragEnd(evt, state.list, res);
        if (state.selectItem) {
          state.selectItem.index = state.list.findIndex(
            e => e.rid === state.selectItem!.rid
          );
          state.list.forEach((e, i) => {
            e.index = i;
          });
          debounceSelect(
            {
              item: toRaw(state.selectItem),
              parentIndex: props.parentIndex,
              index: state.selectItem.index,
              mode: "click"
            },
            100
          );
        }
      }
      // 拖拽结束后，确保 selectItem 指向的是 list 里的最新引用
      if (state.selectItem) {
        const latestInList = state.list.find(
          e => e.rid === state.selectItem!.rid
        );
        if (latestInList) {
          console.log("重新定位selectItem", latestInList, state.selectItem);
          state.selectItem = latestInList; // 重新绑定引用
          state.selectItem.index = state.list.findIndex(
            e => e.rid === state.selectItem!.rid
          );
        }
      }
      handleDBSet();
    }
  });
};
const getCopyItemStyle = (item: BaseInfoDto) => {
  return {
    border: store.copyData?.checkedDatas?.find(e => e.rid === item.rid)
      ? store.copyData?.opType === "copy"
        ? "2px dashed #1890ff"
        : "2px dashed red"
      : "none",
    color: app.darkMode === "light" ? "#272827" : "#e8e5df",
    fill: calcFillColorOnly(item)
  };
};
const keydownSaveListener = (e: any) => {
  if (!state.pressedKeys[e.code]) {
    state.pressedKeys[e.code] = true;
  }
  // console.log('触发ctrl', state.pressedKeys);
  if (navigator.platform.match("Mac") ? e.metaKey : e.ctrlKey) {
    console.log("Ctrl键已触发", e);
    //避免触发浏览器保存网页操作
    // e.preventDefault();
    state.ctrlPressed = true;
  }
  if (e.shiftKey) {
    state.shiftPressed = true;
  }
  // 如果事件目标是输入框或文本域，则不做处理
  if (
    e.target.tagName === "INPUT" ||
    e.target.tagName === "TEXTAREA" ||
    document.getElementsByClassName("ant-modal")?.length
  ) {
    return;
  }
  const viewIndex = state.searchValue
    ? state.selectItem?.viewIndex
    : state.selectItem?.index;
  switch (e.keyCode) {
    case 37:
      console.log("左键被按下");
      if (state.selectItem) {
        calcItemFillColor([state.selectItem]);
        let nextItem: any = null;
        let nextIndex: any = null;
        if (viewIndex === 0) {
          nextIndex = state.searchList.length - 1;
        } else {
          nextIndex = viewIndex - 1;
        }
        nextItem = state.searchList[nextIndex];
        if (nextItem) {
          state.fieldDOMList[nextIndex].style.backgroundColor =
            app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
          state.selectItem.selected = false;
          nextItem.selected = true;
          nextItem.index = state.list.findIndex(e => e.rid === nextItem.rid);
          nextItem.viewIndex = nextIndex;
          nextItem.parentIndex = props.parentIndex;
        }
        state.selectItem = nextItem;
        debounceSelect(
          {
            item: toRaw(state.selectItem),
            parentIndex: props.parentIndex,
            index: nextIndex,
            mode: "click"
          },
          400
        );
      }
      break;
    case 38:
      console.log("上键被按下");
      // 在这里执行上键触发的逻辑
      if (state.selectItem) {
        calcItemFillColor([state.selectItem]);
        let nextItem: any = null;
        let nextIndex: any = null;
        if (viewIndex >= state.listInfo.elementsPerRow) {
          nextIndex = viewIndex - state.listInfo.elementsPerRow;
          nextItem = state.searchList[nextIndex];
          if (nextItem) {
            state.fieldDOMList[nextIndex].style.backgroundColor =
              app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
            state.selectItem.selected = false;
            nextItem.selected = true;
            nextItem.index = state.list.findIndex(e => e.rid === nextItem.rid);
            nextItem.viewIndex = nextIndex;
            nextItem.parentIndex = props.parentIndex;
          }
          state.selectItem = nextItem;
          debounceSelect(
            {
              item: toRaw(state.selectItem),
              parentIndex: props.parentIndex,
              index: nextIndex,
              mode: "click"
            },
            400
          );
        } else {
          state.fieldDOMList[viewIndex].style.backgroundColor =
            app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
        }
      }
      break;
    case 39:
      console.log("右键被按下");
      if (state.selectItem) {
        calcItemFillColor([state.selectItem]);
        let nextItem: any = null;
        let nextIndex: any = null;
        if (viewIndex === state.searchList.length - 1) {
          nextIndex = 0;
        } else {
          nextIndex = viewIndex + 1;
        }
        nextItem = state.searchList[nextIndex];
        if (nextItem) {
          state.fieldDOMList[nextIndex].style.backgroundColor =
            app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
          state.selectItem.selected = false;
          nextItem.selected = true;
          nextItem.index = state.list.findIndex(e => e.rid === nextItem.rid);
          nextItem.viewIndex = nextIndex;
          nextItem.parentIndex = props.parentIndex;
        }
        state.selectItem = nextItem;
        debounceSelect(
          {
            item: toRaw(state.selectItem),
            parentIndex: props.parentIndex,
            index: nextIndex,
            mode: "click"
          },
          400
        );
      }
      break;
    case 40:
      console.log("下键被按下", state.listInfo, viewIndex);
      // 在这里执行下键触发的逻辑
      if (state.selectItem) {
        calcItemFillColor([state.selectItem]);
        let nextItem: any = null;
        let nextIndex: any = null;
        if (
          state.listInfo.totalElements - viewIndex >
          state.listInfo.elementsPerRow
        ) {
          nextIndex = viewIndex + state.listInfo.elementsPerRow;
          nextItem = state.searchList[nextIndex];
          if (nextItem) {
            state.fieldDOMList[nextIndex].style.backgroundColor =
              app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
            state.selectItem.selected = false;
            nextItem.selected = true;
            nextItem.index = state.list.findIndex(e => e.rid === nextItem.rid);
            nextItem.viewIndex = nextIndex;
            nextItem.parentIndex = props.parentIndex;
          }
          state.selectItem = nextItem;
          debounceSelect(
            {
              item: toRaw(state.selectItem),
              parentIndex: props.parentIndex,
              index: nextIndex,
              mode: "click"
            },
            400
          );
        } else {
          state.fieldDOMList[viewIndex].style.backgroundColor =
            app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
        }
      }
      break;
    default:
      break;
  }
};
const keyupSaveListener = (e: any) => {
  // console.log("Ctrl键已释放", e);
  if (e.key === "Control" || e.key === "Meta") {
    state.ctrlPressed = false;
  }
  if (e.key === "Shift") {
    state.shiftPressed = false;
  }
  clearInterval(intervalId);
};
const debounceFn = (value: any, delay: number) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    state.searchList = state.list.filter(e => e?.name.indexOf(value) !== -1);
    onUpdateFieldDOMList();
  }, delay);
};
const debounceCountRows = () => {
  clearTimeout(keyTimer.value);
  //设置定时器
  keyTimer.value = setTimeout(() => {
    const groups = document.getElementById(
      state.displayMode === "tiled" ? "transition-list" : "main-content"
    );
    if (!groups) return;
    AccountHelper.countElementsPerLine(groups, state.listInfo);
  }, 500);
};
// 使用定时器检测长按状态
const intervalId = setInterval(() => {
  if (state.ctrlPressed) {
    console.log("检测到Ctrl键处于长按状态");
    // 这里可以执行长按时的操作
  }
  if (state.shiftPressed) {
    console.log("检测到shift键处于长按状态");
    // 这里可以执行长按时的操作
  }
}, 100);
const handleKeyEvent = () => {
  state.ctrlPressed = false;
  state.shiftPressed = false;
  clearInterval(intervalId);
};
onMounted(() => {
  sortableFn();
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  if (store.displayMode) {
    state.displayMode = store.displayMode;
  }
  themeBtn.value = document.getElementById("theme-button");
  themeBtn.value?.addEventListener("click", (event: any) => {
    themeChangeListener();
  });
  document.addEventListener("keydown", keydownSaveListener);
  // 释放时清除标志
  document.addEventListener("keyup", keyupSaveListener);
  window.addEventListener("blur", handleKeyEvent);
  console.log("InfoList---onMounted");
});
const onUpdateFieldDOMList = (value?: "tiled" | "list") => {
  setTimeout(() => {
    if (value) {
      store.storeDisplayMode(value);
    }
    const className =
      state.displayMode === "tiled" ? "field-item" : "field-list-item";
    state.fieldDOMList = document.getElementsByClassName(className);
    Array.prototype.forEach.call(state.fieldDOMList, e => {
      e.style.fill = app.darkMode === "light" ? "#333333" : "#e8e5df";
      e.style.color = app.darkMode === "light" ? "#272827" : "#e8e5df";
      e.style.backgroundColor = "inherit";
    });
    console.log(
      "InfoList更新onUpdateFieldDOMList",
      state.list,
      state.searchList,
      state.selectItem
    );
    if (state.fieldDOMList.length !== state.searchList.length) return;
    state.searchList.forEach((e, i) => {
      if (
        (state.batchSelectDatas.length > 1 &&
          state.batchSelectDatas.find(d => d.rid === e.rid)) ||
        e.rid === state.selectItem?.rid
      ) {
        state.fieldDOMList[i].style.backgroundColor =
          app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
        // console.log('sss', state.fieldDOMList);
      }
      e.viewIndex = i;
      e.index = state.searchValue
        ? state.list.findIndex(r => r.rid === e.rid)
        : i;
      e.fillColor = calcFillColorOnly(e);
      state.fieldDOMList[i].style.fill = e.fillColor;
    });
    sortableFn();
    debounceCountRows();
    if (state.selectItem) {
      const dto = document.getElementById(state.selectItem.rid);
      if (dto) {
        dto.tabIndex = -1;
        dto.focus();
      }
    }
    // onUpdateSortableData();
    // console.log('样式列表', state.fieldDOMList);
  }, 50);
};
watch(
  () => props.viewSize,
  (currentValue, prevValue) => {
    // console.log('watch监听InfoList外层的分割器拖动变化', currentValue);
    debounceCountRows();
  }
);
watch(
  () => props.info,
  (currentValue: any, prevValue: any) => {
    console.log(
      "watch监听InfoList外层传入info变化",
      currentValue,
      prevValue,
      state.selectItem
    );
    // 如果是自己emit触发的回写，直接跳过，不替换list，保持引用不变
    if (selfUpdating.value) {
      selfUpdating.value = false;
      return;
    }
    const prevSelectedRid = state.selectItem?.rid;
    if (prevValue?.length && currentValue?.[0]?.rid !== prevValue?.[0]?.rid) {
      // 代表同类型的组件切换
      state.selectItem = null;
    }
    state.list = klona(currentValue) as BaseInfoDto[];
    if (prevSelectedRid) {
      const newItem = state.list.find(item => item.rid === prevSelectedRid);
      console.log("重新定位selectItem", state.selectItem, newItem);
      state.selectItem = newItem || null;
    }
    state.list.forEach((f: BaseInfoDto) => {
      if (f) {
        f.selected = f.rid === state.selectItem?.rid;
      }
    });
    state.searchList = state.list;
  },
  {
    immediate: true
  }
);
watch(
  () => props.updateDatas,
  (currentValue: any[], prevValue) => {
    console.log("watch监听InfoList外层传入updateDatas变化", currentValue);
    if (currentValue.length) {
      currentValue.forEach((e: any) => {
        const targetIndex = state.list.findIndex(r => r.rid === e.rid);
        if (targetIndex !== -1) state.list.splice(targetIndex, 1, klona(e));
      });
    } else {
      state.batchSelectDatas = [];
    }
  }
);
watch(
  () => store.displayMode,
  (currentValue, prevValue) => {
    console.log("watch监听InfoList的displayMode变化", currentValue);
    if (currentValue) {
      state.displayMode = currentValue;
    }
  }
);
watchEffect(
  () => {
    // state.projectInfo = klona(store.accountList[store.accountIndex]);
    state.searchList = [];
    // if (store.displayMode) {
    //   state.displayMode = store.displayMode;
    // }
    state.copyData = klona(store.copyData);
    console.log("InfoList监听watchEffect变化", props);
    // state.list = klona(props.info) as BaseInfoDto[];
    if (!state.searchValue) {
      state.searchList = state.list;
    } else {
      state.searchList = state.list.filter(
        e => e.name.indexOf(state.searchValue!) !== -1
      );
    }
    // onUpdateSortableData();
    onUpdateFieldDOMList();
    // console.log('传入InfoList的info数据变化', state.fieldDOMList);
  },
  {
    flush: "post",
    onTrigger(e) {
      // 所追踪数据更改时触发
      console.log("InfoList所追踪数据更改时触发", e);
    }
  }
);
const themeChangeListener = () => {
  if (!state.fieldDOMList?.length) return;
  onUpdateFieldDOMList();
};
function calcItemFillColor(items: BaseInfoDto[], init = true) {
  console.log("calcItemFillColor", state.batchSelectDatas, items);
  if (items.length) {
    const className =
      state.displayMode === "tiled" ? "field-item" : "field-list-item";
    items.forEach(e => {
      const dom: any =
        document.getElementsByClassName(className)[
          state.searchValue ? e.viewIndex : e.index
        ];
      if (!dom) return;
      // dom.style.fill = calcFillColorOnly(e);
      // dom.style.color = app.darkMode === 'light' ? '#272827' : '#e8e5df';
      if (init) dom.style.backgroundColor = "inherit";
      else
        dom.style.backgroundColor =
          app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
      // e.fillColor = dom.style.fill;
    });
  }
}
function handleSelect(
  event: any,
  item: WithNil<BaseInfoDto>,
  index: number,
  mode: "click" | "dbClick"
) {
  if (event.target.tagName !== "INPUT" || event.target.type !== "checkbox") {
    console.log("calcItemFillColor", state.batchSelectDatas);
    if (!state.ctrlPressed && !state.shiftPressed) {
      calcItemFillColor(
        state.batchSelectDatas.length > 1
          ? state.batchSelectDatas
          : state.selectItem
            ? [state.selectItem]
            : []
      );
    }
    if (item) {
      item.selected = true;
      item.index = state.searchValue
        ? state.list.findIndex(e => e.rid === item?.rid)
        : index;
      item.viewIndex = index;
      item.parentIndex = props.parentIndex;
      state.fieldDOMList[index].style.backgroundColor =
        app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
      if (state.ctrlPressed) {
        if (!state.batchSelectDatas.length && state.selectItem) {
          state.batchSelectDatas.push(state.selectItem!);
        } else if (state.batchSelectDatas.find(e => e.rid === item.rid)) {
          state.batchSelectDatas = state.batchSelectDatas.filter(
            e => e.rid !== item.rid
          );
          item.selected = false;
          state.fieldDOMList[index].style.backgroundColor = "inherit";
          state.selectItem =
            state.batchSelectDatas[state.batchSelectDatas.length - 1];
        } else {
          state.batchSelectDatas.push(item);
          state.selectItem = item;
        }
        emits("onBatchSelectChange", state.batchSelectDatas, "ctrl");
      } else if (state.shiftPressed) {
        if (!state.centerShiftData) {
          if (state.selectItem) state.centerShiftData = klona(state.selectItem);
          else state.centerShiftData = klona(item);
        }
        if (state.centerShiftData) {
          const centerIndex = state.searchValue
            ? state.centerShiftData.viewIndex
            : state.centerShiftData.index;
          calcItemFillColor(state.batchSelectDatas, true);
          state.batchSelectDatas = [];
          if (index > centerIndex) {
            state.batchSelectDatas = state.searchList.slice(
              centerIndex,
              index + 1
            );
          } else {
            state.batchSelectDatas = state.searchList.slice(
              index,
              centerIndex + 1
            );
          }
          calcItemFillColor(state.batchSelectDatas, false);
          emits("onBatchSelectChange", state.batchSelectDatas, "shift");
        }
        console.log(
          "是否按住shift键",
          state.centerShiftData,
          state.batchSelectDatas
        );
        state.selectItem = item;
      } else {
        state.list.forEach(e => {
          if (e.rid !== item.rid) {
            e.selected = false;
          }
        });
        if (
          state.batchSelectDatas.length &&
          state.batchSelectDatas.length !== 1
        ) {
          emits("onBatchSelectChange", [item], "click");
        }
        state.batchSelectDatas = [item];
        state.centerShiftData = null;
        state.selectItem = item;
      }
      console.log(
        "---------当前是否长按ctrl------------",
        mode,
        state.batchSelectDatas,
        state.selectItem
      );
      if (state.batchSelectDatas.length) {
        state.batchSelectDatas.forEach(
          e => (e.parentIndex = props.parentIndex)
        );
      }
    }
    if (state.ctrlPressed) return;
    debounceSelect(
      {
        item: toRaw(state.selectItem),
        parentIndex: props.parentIndex,
        index: state.selectItem?.index,
        mode
      },
      400
    );
  }
}
const debounceSelect = (data: any, delay: number) => {
  clearTimeout(selectTimer.value);
  //设置定时器
  selectTimer.value = setTimeout(() => {
    // onUpdateFieldDOMList();
    emits("onSelectChange", props.type, {
      item: toRaw(data.item),
      index: data.index,
      parentIndex: data.parentIndex,
      mode: data.mode
    });
  }, delay);
};
function handleCV(type: MenuOpType) {
  let opType = type;
  state.curOpType = type;
  let CVProps: CVItemPropsNewDto = {} as CVItemPropsNewDto;
  console.log("操作复制粘贴", props, state.batchSelectDatas);
  if (state.batchSelectDatas.length > 1) {
    if (
      ["copy", "cut"].includes(type) &&
      !state.batchSelectDatas.length &&
      !store.copyData?.checkedDatas?.length
    ) {
      message.warning("未选择数据，请重新选择！");
      return;
    }
    if (
      type === "paste" &&
      props.type !== store.copyData?.menuType &&
      !(props.type === "groups" && store.copyData?.menuType === "group")
    ) {
      message.warning("请粘贴同类型的数据！");
      return;
    }
    let checkedDatas: BaseInfoDto[] = [];
    // if (store.copyData?.checkedDatas?.length) {
    //   checkedDatas = store.copyData.checkedDatas.map((e) => toRaw(e));
    // }
    if (["copy", "cut"].includes(type)) {
      if (!state.batchSelectDatas.length) {
        checkedDatas = [];
      } else {
        checkedDatas = state.batchSelectDatas.map(e => {
          if (props.type !== "catalog") {
            if (props.type === "module") {
              e.module_index = [props.parentIndex, state.selectItem?.index];
            } else {
              if (store.curModule)
                e.module_index = [
                  store.curModule.catalogIndex,
                  store.curModule.moduleIndex
                ];
            }
          }
          return e;
        });
      }
    } else {
      checkedDatas = store.copyData?.checkedDatas.map(e => toRaw(e)) || [];
    }
    checkedDatas = checkedDatas.sort((a, b) => a.index - b.index);
    CVProps = {
      checkedDatas: checkedDatas.map(e => klona(e)),
      menuType: props.type === "groups" ? "group" : (props.type as any),
      type: props.bigType.includes("dictionaries") ? "dictionaries" : "groups",
      opType: type,
      // isMultiple: state.isMultipleSelect,
      accountIndex: store.accountIndex,
      extraData:
        props.type === "module" || props.type === "field"
          ? props.parentIndex
          : state.selectItem?.index
    };
  } else {
    if (["copy", "cut"].includes(type) && !state.selectItem) {
      message.warning("请先选中数据后操作！");
      return;
    }
    if (
      type === "paste" &&
      (props.type !== store.copyData?.menuType ||
        (props.bigType.includes("dictionaries") ? "dictionaries" : "groups") !==
          store.copyData?.type) &&
      !(props.type === "groups" && store.copyData?.menuType === "group")
    ) {
      message.warning("请粘贴同类型的数据！");
      return;
    }
    // const data = klona(state.selectItem);
    let data: any = null;
    if (state.selectItem) {
      const latestItem = state.list.find(
        item => item.rid === state.selectItem?.rid
      );
      if (latestItem) {
        data = klona(latestItem);
      }
    }

    if (!data && type !== "paste") return;
    if (data && props.type !== "catalog") {
      if (props.type === "module") {
        data.module_index = [props.parentIndex, state.selectItem?.index];
      } else {
        if (store.curModule)
          data.module_index = [
            store.curModule.catalogIndex,
            store.curModule.moduleIndex
          ];
      }
    }
    CVProps = {
      checkedDatas: data ? [data] : [],
      menuType: props.type === "groups" ? "group" : (props.type as any),
      type: props.bigType.includes("dictionaries") ? "dictionaries" : "groups",
      opType: opType,
      // isMultiple: state.isMultipleSelect,
      accountIndex: store.accountIndex,
      extraData:
        props.type === "module" || props.type === "field"
          ? props.parentIndex
          : state.selectItem?.index
    };
  }
  console.log("操作复制粘贴", CVProps);
  AccountHelper.handleItemCVNew(opType, CVProps, route, (params: any) => {
    console.log(`${opType}成功！`, CVProps, store.curModule);
    onDataChange(params);
  });
}
function handleAdd() {
  setTimeout(() => {
    let dto: any = null;
    console.log("数据新增", props);
    if (!props.bigType.includes("dictionaries")) {
      switch (props.type) {
        case "catalog":
          dto = CatalogInfoDto.create();
          dto.name = dto.caption = "未命名文件夹";
          AccountHelper.handleSameFields("add", state.list, dto, [
            "name",
            "caption"
          ]);
          break;
        case "module":
          dto = ModuleInfoDto.create();
          dto.name = dto.caption = "未命名模块";
          AccountHelper.handleSameFields(
            "add",
            state.list,
            dto,
            ["name", "caption", "table_name"],
            ["table_name"]
          );
          break;
        case "groups":
          dto = GroupInfoDto.create();
          dto.name = dto.caption = "未命名字段集";
          AccountHelper.handleSameFields("add", state.list, dto, [
            "name",
            "caption"
          ]);
          dto.edit.columns = 3;
          break;
        case "field":
          dto = FieldInfoDto.create();
          const stringEditData =
            FieldEditPropertiesDto.createOtherUnnecessary();
          dto.edit = {
            ...dto.edit,
            ...pick(stringEditData, ["char_case", "password_char", "rows"])
          };
          dto.name = dto.caption = "未命名字段";
          const module: any = klona(store.curModule?.module);
          let mainFields: BaseInfoDto[] = flattenDeep(
            module.groups
              .filter(
                (g: any, i: number) => !g.is_table && i !== props.parentIndex
              )
              .map((e: any) => e.fields)
          );
          mainFields = [...mainFields, ...state.list];
          AccountHelper.handleSameFields(
            "add",
            mainFields,
            dto,
            ["name", "caption", "data.field_name"],
            ["data.field_name"]
          );
          dto.edit = {
            ...dto.edit,
            ...pick(FieldEditPropertiesDto.createOtherUnnecessary(), [
              "char_case",
              "password_char",
              "rows",
              "user_left_alignment_on_editing"
            ])
          };
          dto.search = FieldSearchPropertiesDto.create();
          dto.languages = {};
          store.curLanguages.forEach((e: string) => {
            if (e === "$00000804") {
              dto.languages[e] = dto.name;
            } else {
              dto.languages[e] = "";
            }
          });
          console.log("新增字段", dto);
          break;
        case "link":
          dto = LinkInfoDto.create();
          dto.button.embedded = true;
          delete dto?.languages;
          AccountHelper.handleSameFields("add", state.list, dto, [
            "name",
            "button.caption"
          ]);
          dto.button.caption = dto.name;
          break;
        case "fill":
          dto = FillInfoDto.create();
          dto.button.embedded = true;
          delete dto?.languages;
          AccountHelper.handleSameFields("add", state.list, dto, [
            "name",
            "button.caption"
          ]);
          dto.button.caption = dto.name;
          break;
        case "query":
          dto = QueryInfoDto.create();
          dto.button.embedded = true;
          delete dto?.languages;
          AccountHelper.handleSameFields("add", state.list, dto, [
            "name",
            "button.caption"
          ]);
          dto.button.caption = dto.name;
          break;
        case "permission":
          dto = new BaseInfoDto();
          dto.name = dto.caption = "未命名权限";
          AccountHelper.handleSameFields("add", state.list, dto, [
            "name",
            "caption"
          ]);
          break;
        case "language":
          dto = new BaseInfoDto();
          dto.name = dto.caption = "未命名语言资源";
          AccountHelper.handleSameFields("add", state.list, dto, [
            "name",
            "caption"
          ]);
          break;
        default:
          break;
      }
    } else {
      if (props.type === "group") {
        dto = DictionariesInfoDto.create();
        AccountHelper.handleSameFields(
          "add",
          state.list,
          dto,
          ["name", "caption", "table_name"],
          ["table_name"]
        );
      } else {
        dto = FieldInfoDto.create();
        const stringEditData = FieldEditPropertiesDto.createOtherUnnecessary();
        dto.edit = {
          ...dto.edit,
          ...pick(stringEditData, ["char_case", "password_char", "rows"])
        };
        if (dto.view.hasOwnProperty("fixed")) delete dto.view.fixed;
        dto.name = dto.caption = "未命名字段";
        const mainFields = flattenDeep(
          projectInfo.value?.dictionaries.map((e: any) => e.fields)
        );
        AccountHelper.handleSameFields(
          "add",
          mainFields,
          dto,
          ["name", "caption", "data.field_name"],
          ["data.field_name"]
        );
        (dto as any).view.show_in_grid = true;
      }
    }
    if (dto) {
      dto.index = state.list.length;
      dto.parentIndex = props.parentIndex;
      dto.selected = true;
      state.selectItem ? (state.selectItem.selected = false) : null;
    }
    state.selectItem = dto;
    state.list.push(dto);
    console.log("字段新增", dto);
    if (!state.ctrlPressed && !state.shiftPressed) {
      state.batchSelectDatas = [state.selectItem] as BaseInfoDto[];
    }
    debounceSelect(
      {
        item: state.selectItem,
        index: state.selectItem?.index,
        parentIndex: props.parentIndex,
        mode: "click"
      },
      300
    );
    handleDBSet();
  }, 100);
}
function handleDBSet() {
  clearTimeout(setTimer.value);
  setTimer.value = setTimeout(() => {
    console.log("InfoList-----handleDBSet--------");
    // state.projectInfo = klona(store.accountList[store.accountIndex]);
    if (!projectInfo.value) return;
    const selectList = toRaw(state.list);
    const resultList: BaseInfoDto[] = [];
    if (selectList.length) {
      selectList.forEach(e => {
        e.selected = false;
        resultList.push(toRaw(e));
      });
    }
    if (!props.bigType.includes("dictionaries")) {
      if (
        props.type === "permission" ||
        props.type === "language" ||
        props.type === "catalog" ||
        props.type === "module"
      ) {
        switch (props.type) {
          case "catalog":
            projectInfo.value.catalogs = klona(state.list) as any;
            break;
          case "module":
            if (!isNil(props.parentIndex))
              store.storeCurModule(
                {
                  module: toRaw(state.selectItem) as ModuleInfoDto,
                  catalogIndex: state.selectItem?.parentIndex,
                  moduleIndex: state.selectItem?.index,
                  type: "update",
                  accountIndex: store.accountIndex
                },
                false,
                false
              );
            projectInfo.value.catalogs[props.parentIndex].modules = klona(
              state.list
            ) as any;
            console.log("模块类型列表更新后", state.selectItem);
            break;
          case "permission":
            projectInfo.value.permissions = klona(state.list);
            break;
          case "language":
            projectInfo.value.language_resources = klona(state.list);
            break;
        }
        if (state.searchValue) {
          state.searchList = state.list.filter(
            e => e.name.indexOf(state.searchValue!) !== -1
          );
        }
        store.setAccountList("set", projectInfo.value);
      } else {
        const curModule = klona(store.curModule);
        if (curModule?.module) {
          switch (props.type) {
            case "groups":
              curModule.module.groups = toRaw(state.list) as GroupInfoDto[];
              break;
            case "field":
              if (!isNil(props.parentIndex))
                curModule.module.groups[props.parentIndex].fields = toRaw(
                  state.list
                ) as FieldInfoDto[];
              break;
            case "link":
              curModule.module.Links = toRaw(state.list) as LinkInfoDto[];
              break;
            case "fill":
              curModule.module.Fills = toRaw(state.list) as FillInfoDto[];
              break;
            case "query":
              curModule.module.Queries = toRaw(state.list) as QueryInfoDto[];
              break;
          }
          store.storeCurModule(
            {
              module: toRaw(curModule.module),
              catalogIndex: curModule.catalogIndex,
              moduleIndex: curModule.moduleIndex,
              type: "update",
              accountIndex: store.accountIndex
            },
            true
          );
        }
      }
    } else {
      if (props.type === "group") {
        projectInfo.value.dictionaries = klona(state.list) as any;
      } else {
        projectInfo.value.dictionaries[props.parentIndex as number].fields =
          klona(state.list) as any;
      }
      store.setAccountList("set", projectInfo.value);
    }
    console.log(
      "handleDBSet保存后",
      state.list,
      state.selectItem,
      state.batchSelectDatas
    );
    onUpdateFieldDOMList();
    // 标记接下来这次props变化是我自己触发的回写
    selfUpdating.value = true;
    emits("onUpdate", resultList, state.batchSelectDatas);
    // 下一个宏任务清掉标记（防止异常情况下一直true）
    setTimeout(() => {
      selfUpdating.value = false;
    }, 0);
  }, 200);
}
function onDataChange(params: any) {
  console.log(
    "cv操作后数据",
    params,
    state.selectItem,
    state.list,
    state.curOpType
  );
  setTimeout(() => {
    // state.selectItem = null;
    if (
      state.curOpType === "paste" &&
      params &&
      Array.isArray(params) &&
      params.length
    ) {
      state.selectItem = params[0];
      state.selectItem.index = state.list.findIndex(
        e => e.rid === state.selectItem?.rid
      );
      calcItemFillColor([state.selectItem], false);
      state.list.forEach((f: BaseInfoDto) => {
        if (f) {
          if (f.rid !== state.selectItem?.rid) {
            f.selected = false;
          } else {
            f.selected = true;
          }
        }
      });
      debounceSelect(
        {
          item: toRaw(state.selectItem),
          parentIndex: props.parentIndex,
          index: state.selectItem?.index,
          mode: "click"
        },
        300
      );
    }
    emits("onListUpdate");
  }, 100);
}
function batchRemove() {
  console.log("是否多选数据", state.batchSelectDatas);
  Modal.confirm({
    title: "删除数据",
    content: "是否确认删除选中数据？",
    onOk: () => {
      let checkedDatas =
        state.batchSelectDatas.length > 1
          ? state.batchSelectDatas
          : [state.selectItem];
      state.list = state.list.filter(
        e => !checkedDatas.find(c => c.rid === e.rid)
      );
      // state.projectInfo = klona(store.accountList[store.accountIndex]);
      if (!props.bigType.includes("dictionaries")) {
        if (props.type === "catalog") {
          if (!projectInfo.value) return;
          projectInfo.value.catalogs = klona(state.list) as CatalogInfoDto[];
          store.setAccountList("set", projectInfo.value);
        } else if (props.type === "permission" || props.type === "language") {
          const mapped: any = {
            permission: "permissions",
            language: "language_resources"
          };
          if (!projectInfo.value) return;
          projectInfo.value[mapped[props.type]] = klona(state.list) as any;
          store.setAccountList("set", projectInfo.value);
        } else if (props.type === "module") {
          if (!projectInfo.value) return;
          projectInfo.value.catalogs[props.parentIndex as number].modules =
            klona(state.list) as ModuleInfoDto[];
          store.setAccountList("set", projectInfo.value);
        } else {
          const curModule = klona(store.curModule);
          if (!curModule || !curModule.module) return;
          if (props.type === "field" && !isNil(props.parentIndex)) {
            curModule.module.groups[props.parentIndex].fields = klona(
              state.list
            ) as any;
          } else {
            curModule.module[mappedDatas[props.type]] = klona(state.list);
          }
          store.storeCurModule(
            {
              module: toRaw(curModule.module),
              catalogIndex: curModule.catalogIndex,
              moduleIndex: curModule.moduleIndex,
              type: "update",
              accountIndex: store.accountIndex
            },
            true
          );
        }
      } else {
        if (!projectInfo.value) return;
        if (props.type === "group") {
          projectInfo.value.dictionaries = klona(
            state.list
          ) as DictionariesInfoDto[];
        } else {
          projectInfo.value.dictionaries[props.parentIndex as number].fields =
            klona(state.list) as FieldInfoDto[];
        }
        store.setAccountList("set", projectInfo.value);
      }
      if (checkedDatas?.find(e => e.rid === state.selectItem?.rid)) {
        emits("onSelectChange", props.type, null);
        state.selectItem = null;
      }
      state.batchSelectDatas = [];
      message.success(
        `${state.batchSelectDatas.length > 1 ? "批量" : ""}删除成功！`
      );
      emits("onUpdate", state.list, state.batchSelectDatas);
    }
  });
}
function onSearchValue(e: any) {
  if (state.searchValue && state.searchValue.trim() !== "") {
    debounceFn(state.searchValue, 500);
  } else {
    state.searchList = state.list;
  }
  sortableFn();
}
onUnmounted(() => {
  // 所有定时器全部兜底清空
  clearTimeout(timer.value);
  clearTimeout(selectTimer.value);
  clearTimeout(keyTimer.value);
  clearTimeout(setTimer.value);
  // 长按状态检测定时器必须清理
  clearInterval(intervalId);
  // 正确传入事件句柄解绑，避免残留
  themeBtn.value?.removeEventListener("click", themeChangeListener);
  document.removeEventListener("keydown", keydownSaveListener);
  document.removeEventListener("keyup", keyupSaveListener);
  window.removeEventListener("blur", handleKeyEvent);
  // 完全销毁Sortable拖拽实例，释放DOM引用
  if (state.sortableInstance) state.sortableInstance.destroy();
  // 清空所有指向DOM的引用，帮助GC回收
  state.fieldDOMList = null;
  state.list = [];
  state.searchList = [];
  themeBtn.value = null;
});
</script>
<style scoped lang="less">
:deep(.ant-btn) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  padding: 0px 15px;
}
// :deep(.ant-segmented) {
//   background-color: #f5f5f5;
// }
/* 禁用 Sortable.js 默认的幽灵元素效果 */
.no-ghost {
  opacity: 0 !important;
  background: transparent !important;
}

/* 防止拖动时元素闪烁 */
.sortable-chosen {
  transition: none !important;
}
.flip-list-move {
  transition: transform 0.2s;
}
.pane-content {
  height: 100%;
  .title-content {
    position: absolute;
    top: 50px;
    width: 100%;
    left: 0;
  }
  .main-content {
    margin-top: 10px;
    padding-bottom: 30px;
    overflow-y: auto;
    height: 100%;
  }
  .main-content::-webkit-scrollbar {
    display: none; /* Chrome/Safari */
  }
}
.list-title {
  text-align: center;
  font-size: 15px;
  font-weight: bold;
}
.head-area {
  display: flex;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  padding: 0 10px 0px 10px;
  // .add-btn {
  //   position: absolute;
  //   top: 0;
  //   right: 0;
  //   padding: 10px;
  // }
  .display-btn {
    display: flex;
    width: 100%;
  }
}
.field-info-list {
  // padding: 10px 0 0 0;
  min-height: 150px;
  // height: calc(100% - 30px);
  // new-design:11
  height: calc(100% - 50px);
  padding-bottom: 30px;
  .field-item {
    // color: #272827;
    width: 95px;
    height: 80px;
    display: inline-block;
    // justify-items: center;
    // align-content: space-evenly;
    position: relative;
    border-radius: 4px;
    text-align: center;
    margin: 0 10px 10px 0;
    padding: 0 5px;
    cursor: pointer;
    &:hover {
      // background: #e8eaec;
      box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    }
    // &.select {
    //   background: #dbdfe3;
    // }

    .custom-icon {
      color: @field_text_color;
      vertical-align: middle;
    }
    .close-icon {
      // position: absolute;
      // top: 0;
      // right: 0;
      color: red;
      font-size: 14px;
      // display: none;
    }
    &.inherit {
      color: #2b85e4 !important;
      fill: #2b85e4 !important;
    }
    &.temporary {
      color: #ed4014 !important;
      fill: #ed4014 !important;
    }
    &.ride {
      color: #808695 !important;
      fill: #808695 !important;
    }

    &.bold {
      font-weight: bold;
      font-size: 20px;
    }
  }
  .field-list-item {
    position: relative;
    color: #1b1b1b;
    border-radius: 4px;
    text-align: center;
    margin: 0 0 5px 0;
    // line-height: 35px;
    // padding: 0 5px;
    cursor: pointer;
    &:hover {
      // background: #e8eaec;
      box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    }
    // &.select {
    //   background: #dbdfe3;
    // }

    .custom-icon {
      color: @field_text_color;
      vertical-align: middle;
      margin-right: 8px;
    }
    .close-icon {
      // position: absolute;
      // right: 20px;
      color: red;
      font-size: 14px;
      // display: none;
    }
    &.inherit {
      color: #2b85e4 !important;
      fill: #2b85e4 !important;
    }
    &.temporary {
      color: #ed4014 !important;
      fill: #ed4014 !important;
    }
    &.ride {
      color: #808695 !important;
      fill: #808695 !important;
    }

    &.bold {
      font-weight: bold;
      font-size: 20px;
    }
  }
  .field-list-item:nth-child(1) {
    margin-top: 10px;
  }
  .caption {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    text-overflow: ellipsis;
    // line-height: 20px !important;
  }
  .list-caption {
    white-space: nowrap; /* 禁止换行 */
    overflow: hidden; /* 隐藏溢出内容 */
    text-overflow: ellipsis;
  }
}
/* 隐藏Webkit内核浏览器滚动条 */
.field-info-list::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}
</style>
