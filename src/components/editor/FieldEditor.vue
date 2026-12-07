<template>
  <div v-if="state.open">
    <a-modal
      ref="modalRef"
      :width="state.isFullscreen ? '100vw' : '50vw'"
      title="字段编辑器"
      v-model:open="state.open"
      :destroy-on-close="true"
      :wrap-style="{ overflow: 'hidden' }"
      :bodyStyle="state.bodyStyle"
      :style="state.overlayStyle"
      :centered="true"
      :okButtonProps="{}"
      @ok="handleOk"
      @cancel="handleCancel"
    >
      <template #closeIcon>
        <div class="modal-close-x">
          <CustomIcon
            :name="state.isFullscreen ? 'quxiaoquanping1' : 'quanping'"
            size="16"
            :title="state.isFullscreen ? '取消全屏' : '打开全屏'"
            style="margin-right: 5px; fill: #1890ff"
            @click="openFullScreenModal($event)"
          ></CustomIcon>
          <CloseOutlined @click="handleCancel" />
        </div>
      </template>
      <Splitter
        class="splitter"
        size="57%"
        minLeft="20%"
        minRight="15%"
        :collapsible="true"
        collapseDirection="after"
        splitBarSize="2px"
        @size-change="debounceCountRows"
      >
        <template #left>
          <div class="left-panel">
              <div
                class="head-area"
                :style="{
                  backgroundColor:
                    app.darkMode === 'light' ? '#f9f9f9' : 'rgb(53 53 53)',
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
                </div>
                <div class="add-btn">
                  <a-space>
                    <a-button type="primary" @click="handleAdd">新增</a-button>
                    <a-button
                      type="primary"
                      danger
                      @click="batchRemove"
                      :disabled="calcBatchBtnDisable()"
                      >删除</a-button
                    >
                  </a-space>
                </div>
              </div>
              <div
                id="field-editor-list"
                class="field-editor-list"
                :style="{
                  overflowY: state.displayMode === 'tiled' ? 'auto' : 'inherit',
                  paddingTop: state.displayMode === 'tiled' ? '10px' : '0px'
                }"
              >
                <template v-if="state.displayMode === 'tiled'" key="tiled">
                  <div
                    class="field-editor-item"
                    v-for="(item, index) in state.paramsList"
                    :key="item.rid"
                    :class="{
                      select: item?.selected
                    }"
                    @click="onSelectItemChange($event, item, index)"
                    @mouseenter="handleMouseOver(item, index)"
                    @mouseleave="handleMouseLeave(item, index)"
                  >
                    <CustomIcon
                      class="custom-icon"
                      :name="getFieldIcon(item)"
                      :size="28"
                    ></CustomIcon>
                    <div class="caption">{{ item.name }}</div>
                  </div>
                </template>
                <template v-else key="list">
                  <div class="pane-content">
                    <div class="title-content">
                      <a-row>
                        <a-col
                          :span="8"
                          style="
                            padding-left: 8px;
                            font-size: 15px;
                            font-weight: bold;
                          "
                          >名称</a-col
                        >
                        <a-col
                          :span="10"
                          class="list-title p-r-10"
                          style="text-align: left"
                          >所在路径</a-col
                        >
                        <a-col
                          :span="6"
                          class="list-title"
                          style="text-align: left"
                          >类别</a-col
                        >
                      </a-row>
                      <a-divider
                        :style="{
                          border: `1px solid ${
                            app.darkMode === 'light'
                              ? 'rgba(5, 5, 5, 0.06)'
                              : '#3e4141'
                          }`,
                          margin: '5px 0'
                        }"
                      />
                    </div>
                    <div id="editor-main-content" class="editor-main-content">
                      <div
                        v-for="(item, index) in state.paramsList"
                        :id="item?.rid"
                        :key="item?.rid"
                        :title="item?.name"
                        class="field-editor-list-item"
                        :class="{
                          select: item?.selected
                        }"
                        @mouseenter="handleMouseOver(item, index)"
                        @mouseleave="handleMouseLeave(item, index)"
                        @click="onSelectItemChange($event, item, index)"
                      >
                        <a-row>
                          <a-col :span="8" style="padding-left: 8px">
                            <div style="display: flex; align-items: center">
                              <div>
                                <CustomIcon
                                  class="custom-icon"
                                  :name="getFieldIcon(item)"
                                  :fillColor="item.fillColor"
                                  :size="24"
                                ></CustomIcon>
                              </div>
                              <div class="list-caption">
                                {{ item?.name }}
                              </div>
                            </div>
                          </a-col>
                          <a-col
                            :span="10"
                            class="flex"
                            style="text-align: left"
                          >
                            {{ state.fillInfo?.name + ".数据填充.参数" }}
                          </a-col>
                          <a-col :span="6" style="text-align: left">{{
                            "填充参数"
                          }}</a-col>
                        </a-row>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </div>
        </template>
        <template #right>
          <div v-if="state.selectItem" style="height: 100%">
            <InfoCard
              v-if="!state.isShowListContentEditor"
              :info="state.selectItem"
            >
              <CompactForm
                :infoType="'field-editor'"
                :formArray="formState.formArray"
                :formGroup="formState.formGroup"
                :filterOptionList="formState.filterOptionList"
                :displayCollapsePanel="state.activeCollapseKey"
                @btnClick="handleBtnClick"
                @onSelectChange="onSelectChange"
                @onCheckboxGroupChange="onCheckboxGroupChange"
                @valueChange="onFormValueChange"
              ></CompactForm>
            </InfoCard>
            <ListContentEditor
              v-if="state.isShowListContentEditor"
              :info="formState.formGroup"
              @onCloseEditor="onCloseEditor"
            ></ListContentEditor>
          </div>
        </template>
      </Splitter>
    </a-modal>
    <FieldTree
      :isShowModal="state.isShowFieldTreeModal"
      :rootNodeType="state.rootNodeType"
      :allowDataType="allowType"
      @onSave="onSaveField"
      @onCloseModal="state.isShowFieldTreeModal = false"
    ></FieldTree>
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
  toRaw,
  onUnmounted,
  watch
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { message, Modal, theme } from "ant-design-vue";
import { CloseOutlined } from "@ant-design/icons-vue";
import { SelectItemDto, WithNil } from "@/model/basic-model";
import {
  AccountDto,
  BaseInfoDto,
  BasicFormItemDto,
  FieldInfoDto,
  FieldTreeSelectDto,
  FillInfoDto,
  FillParamsDto,
  GroupInfoDto,
  ModuleInfoDto
} from "@/model/account-model";
import { AccountHelper } from "@/utils/account-helper";
import { pick } from "lodash-es";
import {
  BasicDataType,
  DataEditType,
  FieldEditPropertiesDto,
  MenuOpType
} from "@/model/properties-model";
import { FillParamsInfoFormArray } from "@/model/const/form";
import { AutoTranslateDatas, defaultI18nDatas } from "@/model/const/language";
import { RootTreeNodeType, calcFillColorOnly } from "@/model/const/tree";
import { useAppStore } from "@/store/modules/app";
import { getFieldIcon } from "@/model/const/tree";
import { klona } from "klona";
import { displayListModeData } from "@/model/const/menu";
import Sortable from "sortablejs";

defineOptions({ name: "FieldEditor" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const props = defineProps({
  info: {
    type: Object,
    default: {}
  },
  isShowModal: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(["onCloseModal", "onSave"]);
const state = reactive<{
  open: boolean;
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<ModuleInfoDto>;
  fillInfo: WithNil<FillInfoDto>;
  paramsList: FillParamsDto[];
  selectItem: WithNil<FillParamsDto>;
  cloneSelectItem: WithNil<FillParamsDto>;
  activeCollapseKey: string[];
  curEditorType: WithNil<string>;
  unnecessaryFieldEditData: FieldEditPropertiesDto;
  translateDatas: Record<string, any>;
  isShowFormulaEditor: boolean;
  isShowListContentEditor: boolean;
  isShowFieldTreeModal: boolean;
  rootNodeType: RootTreeNodeType[];
  fieldDOMList: any;
  listInfo: {
    elementsPerRow: number;
    totalRows: number;
    totalElements: number;
  };
  batchSelectDatas: FillParamsDto[];
  ctrlPressed: boolean;
  shiftPressed: boolean;
  centerShiftData: WithNil<BaseInfoDto>;
  isFullscreen: boolean;
  overlayStyle: any;
  bodyStyle: any;
  displayMode: "tiled" | "list";
  sortableInstance: any;
}>({
  open: false,
  projectInfo: null,
  curModule: null,
  fillInfo: null,
  paramsList: [],
  selectItem: null,
  cloneSelectItem: null,
  activeCollapseKey: ["Base", "EditProperties"],
  curEditorType: null,
  unnecessaryFieldEditData: FieldEditPropertiesDto.createOtherUnnecessary(),
  translateDatas: defaultI18nDatas,
  isShowFormulaEditor: false,
  isShowListContentEditor: false,
  isShowFieldTreeModal: false,
  rootNodeType: [],
  fieldDOMList: [],
  listInfo: {
    elementsPerRow: 0,
    totalRows: 0,
    totalElements: 0
  },
  batchSelectDatas: [],
  ctrlPressed: false,
  shiftPressed: false,
  centerShiftData: null,
  isFullscreen: false,
  overlayStyle: {},
  bodyStyle: {
    height: "55vh",
    padding: 0
  },
  displayMode: "tiled", // list
  sortableInstance: null
});
const formState = reactive<{
  formGroup: FillParamsDto;
  formArray: Record<string, BasicFormItemDto[][]>;
  filterOptionList: any[];
}>({
  formGroup: FillParamsDto.create(),
  formArray: FillParamsInfoFormArray,
  filterOptionList: []
});

const allowType = ref([]);
const themeBtn = ref();
const timer = ref();
const keyTimer = ref();
const displayModeData = ref(displayListModeData);
const sortableFn = () => {
  const res =
    state.displayMode === "tiled"
      ? document.getElementById("field-editor-list")
      : document.getElementById("editor-main-content");
  if (res) {
    state.sortableInstance = new Sortable(res, {
      multiDrag: true,
      selectedClass: "select",
      multiDragKey: "ctrl", // 或'shift'
      onEnd: evt => {
        console.log("批量拖拽事件", evt);
        if (evt.oldIndicies?.length > 1) {
          const movedItems = evt.oldIndicies.map(
            i => state.paramsList[i.index]
          );
          state.paramsList = state.paramsList.filter(
            e => !evt.oldIndicies.find(r => r.multiDragElement.id === e.rid)
          );
          state.paramsList.splice(evt.newIndicies[0].index, 0, ...movedItems);
          console.log("批量拖拽后list", state.paramsList);
        } else {
          AccountHelper.DragEnd(evt, state.paramsList, res);
          if (state.selectItem) {
            state.selectItem.index = state.paramsList.findIndex(
              e => e.rid === state.selectItem!.rid
            );
            state.paramsList.forEach((e, i) => {
              e.index = i;
            });
            debounceSelect(state.selectItem, 100);
          }
        }
      }
    });
  }
};
const themeChangeListener = () => {
  setTimeout(() => {
    const className =
      state.displayMode === "tiled"
        ? "field-editor-item"
        : "field-editor-list-item";
    state.fieldDOMList = document.getElementsByClassName(className);
    console.log("切换显示", state.fieldDOMList, state.selectItem);
    if (state.fieldDOMList?.length) {
      Array.prototype.forEach.call(state.fieldDOMList, (e, i) => {
        e.style.fill = app.darkMode === "light" ? "#333333" : "#e8e5df";
        e.style.color = app.darkMode === "light" ? "#272827" : "#e8e5df";
        e.style.backgroundColor = "inherit";
      });
      state.paramsList.forEach((e, i) => {
        if (e.rid === state.selectItem?.rid) {
          state.fieldDOMList[i].style.backgroundColor =
            app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
        }
        e.index = i;
        e.fillColor = calcFillColorOnly(e);
        state.fieldDOMList[i].style.fill = e.fillColor;
      });
    }
    sortableFn();
    if (state.selectItem) {
      const dto = document.getElementById(state.selectItem.rid);
      if (dto) {
        dto.tabIndex = -1;
        dto.focus();
      }
    }
  }, 50);
};
const debounceCountRows = () => {
  clearTimeout(keyTimer.value);
  //设置定时器
  keyTimer.value = setTimeout(() => {
    const groups = document.getElementById(
      state.displayMode === "tiled"
        ? "field-editor-list"
        : "editor-main-content"
    );
    // console.log('组别', groups);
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
const keyupSaveListener = (e: any) => {
  if (e.key === "Control" || e.key === "Meta") {
    state.ctrlPressed = false;
  }
  if (e.key === "Shift") {
    state.shiftPressed = false;
  }
  clearInterval(intervalId);
};
const handleKeyEvent = () => {
  state.ctrlPressed = false;
  state.shiftPressed = false;
  clearInterval(intervalId);
};
onMounted(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  sortableFn();
  if (store.displayMode) {
    state.displayMode = store.displayMode;
  }
  handleSpecialFieldProps();
  document.addEventListener("keydown", keydownSaveListener);
  // 释放时清除标志
  document.addEventListener("keyup", keyupSaveListener);
  window.addEventListener("blur", handleKeyEvent);
  themeBtn.value = document.getElementById("theme-button");
  themeBtn.value?.addEventListener("click", themeChangeListener);
});
watch(
  () => props.isShowModal,
  (currentValue, prevValue) => {
    if (currentValue !== null) {
      state.open = currentValue;
    }
    if (state.open) {
      state.fillInfo = props.info as FillInfoDto;
      state.paramsList = klona(state.fillInfo.params) || [];
      if (state.open) {
        state.curModule = store.curModule
          ? (klona(store.curModule.module) as ModuleInfoDto)
          : null;
        state.isShowListContentEditor = false;
        setTimeout(() => {
          themeChangeListener();
          debounceCountRows();
          translateInfo();
          AccountHelper.dragModalTitleListener();
        }, 100);
      }
    }
  },
  {
    immediate: true
  }
);
// watchEffect(() => {

// });
const calcBatchBtnDisable = () => {
  if (state.batchSelectDatas.length > 1) {
    return false;
  } else {
    if (!state.selectItem) return true;
    else return false;
  }
};
const handleMouseOver = (item: any, index: number) => {
  if (
    !state.fieldDOMList[index] ||
    (state.batchSelectDatas.length > 1 &&
      state.batchSelectDatas.find(e => e.rid === item.rid)) ||
    item?.rid === state.selectItem?.rid
  )
    return;
  state.fieldDOMList[index].style.backgroundColor =
    app.darkMode === "light" ? "#e8eaec" : "#262b32";
};
const handleMouseLeave = (item: any, index: number) => {
  if (
    !state.fieldDOMList[index] ||
    (state.batchSelectDatas.length > 1 &&
      state.batchSelectDatas.find(e => e.rid === item.rid)) ||
    item?.rid === state.selectItem?.rid
  )
    return;
  state.fieldDOMList[index].style.backgroundColor = "inherit";
  // state.fieldDOMList[index].style.fill = calcFillColorOnly(item);
  // state.fieldDOMList[index].style.color =
  //   app.darkMode === 'light' ? '#272827' : '#e8e5df';
};
function calcItemFillColor(items: BaseInfoDto[], init = true) {
  if (items.length) {
    items.forEach(e => {
      const className =
        state.displayMode === "tiled"
          ? "field-editor-item"
          : "field-editor-list-item";
      const dom: any = document.getElementsByClassName(className)[e.index];
      if (!dom) return;
      // dom.style.fill = calcFillColorOnly(e);
      // dom.style.color = app.darkMode === 'light' ? '#272827' : '#e8e5df';
      if (init) dom.style.backgroundColor = "inherit";
      else
        dom.style.backgroundColor =
          app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
    });
  }
}
const onUpdateFieldDOMList = () => {
  themeChangeListener();
  debounceCountRows();
};
const keydownSaveListener = (e: any) => {
  if (navigator.platform.match("Mac") ? e.metaKey : e.ctrlKey) {
    //避免触发浏览器保存网页操作
    // e.preventDefault();
    // console.log('触发ctrl', e);
    state.ctrlPressed = true;
  }
  if (e.shiftKey) {
    state.shiftPressed = true;
  }
  // 如果事件目标是输入框或文本域，则不做处理
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
    return;
  }
  switch (e.keyCode) {
    case 37:
      console.log("左键被按下");
      if (state.selectItem) {
        calcItemFillColor([state.selectItem]);
        let nextItem: any = null;
        let nextIndex: any = null;
        if (state.selectItem.index === 0) {
          nextIndex = state.paramsList.length - 1;
        } else {
          nextIndex = state.selectItem.index - 1;
        }
        nextItem = state.paramsList[nextIndex];
        if (nextItem) {
          state.fieldDOMList[nextIndex].style.backgroundColor =
            app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
          state.selectItem.selected = false;
          nextItem.selected = true;
          nextItem.index = nextIndex;
        }
        state.selectItem = nextItem;
        debounceSelect(state.selectItem, 400);
      }
      break;
    case 38:
      console.log("上键被按下");
      // 在这里执行上键触发的逻辑
      if (state.selectItem) {
        calcItemFillColor([state.selectItem]);
        let nextItem: any = null;
        let nextIndex: any = null;
        if (state.selectItem.index >= state.listInfo.elementsPerRow) {
          nextIndex = state.selectItem.index - state.listInfo.elementsPerRow;
          nextItem = state.paramsList[nextIndex];
          if (nextItem) {
            state.fieldDOMList[nextIndex].style.backgroundColor =
              app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
            state.selectItem.selected = false;
            nextItem.selected = true;
            nextItem.index = nextIndex;
          }
          state.selectItem = nextItem;
          debounceSelect(state.selectItem, 400);
        } else {
          state.fieldDOMList[state.selectItem.index].style.backgroundColor =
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
        if (state.selectItem.index === state.paramsList.length - 1) {
          nextIndex = 0;
        } else {
          nextIndex = state.selectItem.index + 1;
        }
        nextItem = state.paramsList[nextIndex];
        if (nextItem) {
          state.fieldDOMList[nextIndex].style.backgroundColor =
            app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
          state.selectItem.selected = false;
          nextItem.selected = true;
          nextItem.index = nextIndex;
        }
        state.selectItem = nextItem;
        debounceSelect(state.selectItem, 400);
      }
      break;
    case 40:
      console.log("下键被按下", state.listInfo, state.selectItem?.index);
      // 在这里执行下键触发的逻辑
      if (state.selectItem) {
        calcItemFillColor([state.selectItem]);
        let nextItem: any = null;
        let nextIndex: any = null;
        if (
          state.listInfo.totalElements - state.selectItem.index >
          state.listInfo.elementsPerRow
        ) {
          nextIndex = state.selectItem.index + state.listInfo.elementsPerRow;
          nextItem = state.paramsList[nextIndex];
          if (nextItem) {
            state.fieldDOMList[nextIndex].style.backgroundColor =
              app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
            state.selectItem.selected = false;
            nextItem.selected = true;
            nextItem.index = nextIndex;
          }
          state.selectItem = nextItem;
          debounceSelect(state.selectItem, 400);
        } else {
          state.fieldDOMList[state.selectItem.index].style.backgroundColor =
            app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
        }
      }
      break;
    default:
      break;
  }
};
const debounceSelect = (data: any, delay: number) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    handleCheckboxGroupField();
    handleSpecialFieldProps();
    data.selected = true;
    formState.formGroup = state.selectItem = data;
    state.cloneSelectItem = klona(data);
    AccountHelper.calcFormArrayPropsClass(
      "field",
      data,
      formState.formArray,
      state.translateDatas
    );
    state.paramsList.forEach(e => {
      if (e.rid !== data.rid) {
        e.selected = false;
      }
    });
    onUpdateFieldDOMList();
    console.log("选中项", state.paramsList);
  }, delay);
};
function translateInfo() {
  Object.entries(AutoTranslateDatas).forEach(([key, value]: [string, any]) => {
    state.translateDatas[key] = value?.["$00000409"];
  });
}
/** 解析处理复选框组字段数据 */
function handleCheckboxGroupField() {
  formState.formGroup.edit.dataButtonsList =
    AccountHelper.handleStringArrayData(formState.formGroup.edit.data_buttons);
}
function handleSpecialFieldProps() {
  formState.formArray["Base"].forEach((e: any) => {
    e.forEach((ele: any) => {
      if (ele.name === "default_data") {
        formState.filterOptionList.push({
          name: "default_data",
          fn: ele.filterOption
        });
      }
    });
  });
  formState.formArray["EditProperties"].forEach((e: any) => {
    e.forEach((ele: any) => {
      if (ele.name === "editor") {
        onSelectChange(formState.formGroup.data_type, {
          name: "data_type"
        } as BasicFormItemDto);
      }
    });
  });
}
function onCheckboxGroupChange(value: string[], item: BasicFormItemDto) {
  const parseString = value.length ? `[${value.toLocaleString()}]` : "";
  switch (item.name) {
    case "dataButtonsList":
      formState.formGroup.edit.data_buttons = parseString;
      break;
  }
}
function openFullScreenModal(e: any) {
  state.isFullscreen = !state.isFullscreen;
  state.overlayStyle = AccountHelper.fullScreen(
    e,
    state.isFullscreen,
    state.bodyStyle,
    false
  );
  if (!state.isFullscreen) {
    Object.assign(state.bodyStyle, {
      height: "55vh"
    });
  }
}
function handleAdd() {
  let dto = FillParamsDto.create();
  dto.name = dto.caption = "Param";
  AccountHelper.handleSameFields("add", state.paramsList, dto, ["name"]);
  dto.edit = {
    ...dto.edit,
    ...pick(state.unnecessaryFieldEditData, ["char_case", "password_char"])
  };
  dto.index = state.paramsList.length;
  dto.languages = {};
  store.curLanguages.forEach((e: string) => {
    if (e === "$00000804") {
      dto.languages[e] = dto.name;
    } else {
      dto.languages[e] = "";
    }
  });
  console.log("当前params列表", state.paramsList);
  state.paramsList.push(dto);
  if (!state.ctrlPressed && !state.shiftPressed) {
    state.batchSelectDatas = [dto];
  }
  debounceSelect(dto, 300);
}
function handleDelete(index: number) {
  state.paramsList.splice(index, 1);
  state.selectItem = null;
}
function onSelectItemChange(event: any, item: any, index: number) {
  if (event.target.tagName !== "INPUT" || event.target.type !== "checkbox") {
    if (!state.ctrlPressed && !state.shiftPressed) {
      calcItemFillColor(
        state.batchSelectDatas.length > 1
          ? state.batchSelectDatas
          : state.selectItem
            ? [state.selectItem]
            : []
      );
    }
    // if (
    //   state.selectItem &&
    //   state.paramsList.find(l => l.rid === state.selectItem?.rid)
    // ) {
    //   state.fieldDOMList[state.selectItem.index].style.fill =
    //     app.darkMode === 'light' ? '#333333' : '#e8e5df';
    //   state.fieldDOMList[state.selectItem.index].style.color =
    //     app.darkMode === 'light' ? '#272827' : '#e8e5df';
    //   state.fieldDOMList[state.selectItem.index].style.backgroundColor =
    //     'inherit';
    // }
    if (item) {
      item.selected = true;
      item.index = index;
      // state.selectItem = item;
      state.fieldDOMList[index].style.backgroundColor =
        app.darkMode === "light" ? "#dbdfe3" : "#252F3D";
      // formState.formGroup = item;
      handleCheckboxGroupField();
      handleSpecialFieldProps();
      console.log("选中项", formState.formGroup);
      AccountHelper.calcFormArrayPropsClass(
        "field",
        item,
        formState.formArray,
        state.translateDatas
      );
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
        // if (state.batchSelectDatas.find(e => e.rid === item.rid)) {
        //   state.batchSelectDatas = state.batchSelectDatas.filter(
        //     e => e.rid !== item.rid
        //   );
        //   item.selected = false;
        // } else {
        //   state.batchSelectDatas.push(item);
        // }
      } else if (state.shiftPressed) {
        if (!state.centerShiftData) {
          if (state.selectItem) state.centerShiftData = klona(state.selectItem);
          else state.centerShiftData = klona(item);
        }
        if (state.centerShiftData) {
          calcItemFillColor(state.batchSelectDatas, true);
          state.batchSelectDatas = [];
          if (index > state.centerShiftData.index) {
            state.batchSelectDatas = state.paramsList.slice(
              state.centerShiftData.index,
              index + 1
            );
          } else {
            state.batchSelectDatas = state.paramsList.slice(
              index,
              state.centerShiftData.index + 1
            );
          }
          calcItemFillColor(state.batchSelectDatas, false);
        }
        console.log(
          "是否按住shift键",
          state.centerShiftData,
          state.batchSelectDatas
        );
        state.selectItem = item;
      } else {
        state.paramsList.forEach(e => {
          if (e.rid !== item.rid) {
            e.selected = false;
          }
        });
        state.batchSelectDatas = [item];
        state.centerShiftData = null;
        state.selectItem = formState.formGroup = item;
        state.cloneSelectItem = klona(item);
      }
      console.log(
        "---------当前是否长按ctrl------------",
        state.ctrlPressed,
        state.batchSelectDatas
      );
    }
  }
}
function handleBtnClick(item: BasicFormItemDto) {
  state.curEditorType = item.name;
  switch (item.name) {
    case "items_class_name":
      state.isShowListContentEditor = true;
      break;
    case "object_name":
      if (formState.formGroup.edit.link_class_name === "Dictionary") {
        state.rootNodeType = ["dictionaries"];
      } else {
        state.rootNodeType = ["space"];
      }
      state.isShowFieldTreeModal = true;
      break;
  }
}
function onSelectChange(value: string, item: BasicFormItemDto) {
  switch (item.name) {
    case "data_type":
      let editorList: DataEditType[] = [];
      let optionsList: any[] = [];
      console.log("data_type触发", value, item);
      switch (value) {
        case "dtString":
          editorList = ["TextEdit", "MaskEdit", "ComboBox", "ButtonEdit"];
          optionsList = [
            {
              value: "%UserName%",
              label: "%UserName%"
            },
            {
              value: "%Department%",
              label: "%Department%"
            }
          ];
          Object.entries(formState.formArray).forEach(([key, value]) => {
            if (key === "Base") {
              value.forEach(e => {
                e.forEach(ele => {
                  if (ele.name === "default_data") {
                    ele.options = optionsList;
                  }
                });
              });
            } else if (key === "EditProperties") {
              value.forEach(e => {
                e.forEach(ele => {
                  if (ele.name === "editor") {
                    ele.data = editorList;
                  }
                });
              });
            }
          });
          break;
        case "dtInteger":
        case "dtFloat":
          editorList = [
            "SpinEdit",
            "CalcEdit",
            "CurrencyEdit",
            "TextEdit",
            "ComboBox",
            "ButtonEdit"
          ];
          optionsList = [];
          Object.entries(formState.formArray).forEach(([key, value]) => {
            if (key === "Base") {
              value.forEach(e => {
                e.forEach(ele => {
                  if (ele.name === "default_data") {
                    ele.options = optionsList;
                  }
                });
              });
            } else if (key === "EditProperties") {
              value.forEach(e => {
                e.forEach(ele => {
                  if (ele.name === "editor") {
                    ele.data = editorList;
                  }
                });
              });
            }
          });
          break;
        case "dtBoolean":
          editorList = ["CheckBox"];
          optionsList = [
            {
              value: "True",
              label: "True"
            },
            {
              value: "False",
              label: "False"
            }
          ];
          Object.entries(formState.formArray).forEach(([key, value]) => {
            if (key === "Base") {
              value.forEach(e => {
                e.forEach(ele => {
                  if (ele.name === "default_data") {
                    ele.options = optionsList;
                  }
                });
              });
            } else if (key === "EditProperties") {
              value.forEach(e => {
                e.forEach(ele => {
                  if (ele.name === "editor") {
                    ele.data = editorList;
                  }
                });
              });
            }
          });
          break;
        case "dtDateTime":
          editorList = ["DateEdit", "TimeEdit"];
          optionsList = [
            {
              value: "%Date%",
              label: "%Date%"
            },
            {
              value: "%DateTime%",
              label: "%DateTime%"
            }
          ];
          Object.entries(formState.formArray).forEach(([key, value]) => {
            if (key === "Base") {
              value.forEach(e => {
                e.forEach(ele => {
                  if (ele.name === "default_data") {
                    ele.options = optionsList;
                  }
                });
              });
            } else if (key === "EditProperties") {
              value.forEach(e => {
                e.forEach(ele => {
                  if (ele.name === "editor") {
                    ele.data = editorList;
                  }
                });
              });
            }
          });
          break;
      }
      if (!editorList.includes(formState.formGroup.edit.editor)) {
        console.log("不包含,修改初始属性", formState.formGroup);
        formState.formGroup.edit.editor = editorList[0];
        onSelectChange(editorList[0], {
          name: "editor"
        } as BasicFormItemDto);
      }
      // if (
      //   !optionsList.find(e => e.value === formState.formGroup.default_data)
      // ) {
      //   formState.formGroup.default_data = null;
      // }
      break;
    case "editor":
      console.log(
        "editor触发",
        state.cloneSelectItem?.edit.editor,
        value,
        state.cloneSelectItem?.edit
      );
      if (state.cloneSelectItem?.edit.editor === value) {
        formState.formGroup.edit = klona(state.cloneSelectItem?.edit);
      } else {
        let dto = FieldEditPropertiesDto.create();
        dto.editor = value as DataEditType;
        switch (value) {
          case "TextEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char"
              ])
            };
            break;
          case "MaskEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char",
                "edit_mark"
              ])
            };
            break;
          case "ComboBox":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char",
                "drop_down_list_style",
                "auto_fill",
                "items",
                "items_class_name"
              ])
            };
            break;
          case "ButtonEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "char_case",
                "password_char",
                "link",
                "link_class_name"
              ])
            };
            break;
          case "SpinEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "display_format",
                "edit_format",
                "increment",
                "large_increment",
                "max_value",
                "min_value",
                "use_ctrl_increment",
                "use_display_format_when_editing"
              ])
            };
            break;
          case "CalcEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "display_format",
                "precision",
                "quick_close",
                "scientific_format",
                "use_thousand_separator"
              ])
            };
            break;
          case "CurrencyEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "decimal_places",
                "display_format",
                "edit_format",
                "increment",
                "large_increment",
                "max_value",
                "min_value",
                "nullable",
                "null_string",
                "use_ctrl_increment",
                "use_display_format_when_editing"
              ])
            };
            dto.display_format = "$,0.00;($,0.00)";
            break;
          case "DateEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "arrows_for_year",
                "data_buttons",
                "data_on_error",
                "kind",
                "save_time",
                "show_time",
                "week_numbers",
                "years_in_month_list"
              ])
            };
            dto.kind = "ckDate";
            break;
          case "TimeEdit":
            dto = {
              ...dto,
              ...pick(state.unnecessaryFieldEditData, [
                "password_char",
                "auto_correct_hours",
                "circular",
                "show_date",
                "time_format",
                "use24_hour_format",
                "use_ctrl_increment",
                "use_time_format_when_unfocused"
              ])
            };
            break;
        }
        formState.formGroup.edit = dto;
        handleCheckboxGroupField();
        console.log("edit", formState.formGroup.edit);
      }
      break;
    case "link_class_name":
      if (!formState.formGroup.edit.link) return;
      if (state.cloneSelectItem?.edit.link_class_name !== value) {
        formState.formGroup.edit.object_name =
          formState.formGroup.edit.link.object_name = null;
      } else {
      }
      break;
  }
  formState.formArray = { ...formState.formArray };
  console.log("更新formArray", formState.formArray);
}
function onSaveField(params: FieldTreeSelectDto) {
  console.log("接收选中项", params);
  if (!formState.formGroup.edit.link) return;
  formState.formGroup.edit.object_name =
    formState.formGroup.edit.link.object_name =
      AccountHelper.createSplitFieldByPoint(params, true);
  // debounceSave(formState.formGroup, 1000);
}
function onCloseEditor(data: any) {
  switch (state.curEditorType) {
    case "items_class_name":
      state.isShowListContentEditor = false;
      formState.formGroup.edit = data as FieldEditPropertiesDto;
      formState.formGroup.edit.items = toRaw(data.items);
      break;
  }
  // debounceSave(formState.formGroup, 1000);
}
function onFormValueChange(data: FieldInfoDto) {
  console.log("校验后表单数据", data);
  data.edit.items = toRaw(data.edit.items);
  data.edit.link = toRaw(data.edit.link);
  // debounceSave(data, 1000);
}
function handleOk() {
  if (!state.fillInfo) return;
  state.fillInfo.params = state.paramsList.map(e => toRaw(e)) || [];
  emits("onSave", state.fillInfo);
  emits("onCloseModal");
}
function handleCancel() {
  emits("onCloseModal");
}
function batchRemove() {
  console.log("是否多选数据", state.batchSelectDatas);
  Modal.confirm({
    title: "删除数据",
    content: "是否确认删除选中数据？",
    onOk: () => {
      let checkedDatas: BaseInfoDto[] =
        state.batchSelectDatas.length > 1
          ? state.batchSelectDatas
          : state.selectItem
            ? [state.selectItem]
            : [];
      state.paramsList = state.paramsList.filter(
        e => !checkedDatas.find(c => c.rid === e.rid)
      );
      state.batchSelectDatas = [];
      onUpdateFieldDOMList();
      message.success(
        `${state.batchSelectDatas.length > 1 ? "批量" : ""}删除成功！`
      );
    }
  });
}
onUnmounted(() => {
  document.removeEventListener("keydown", keydownSaveListener);
  themeBtn.value?.removeEventListener("click", themeChangeListener);
  document.removeEventListener("keyup", keyupSaveListener);
  window.removeEventListener("blur", handleKeyEvent);
  themeBtn.value = null;
  clearInterval(intervalId);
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
:deep(.ant-collapse) {
  background-color: transparent !important;
}
.left-panel {
  position: relative;
  height: 100%;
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
// .add-btn {
//   position: absolute;
//   top: 0;
//   right: 0;
//   padding: 10px;
//   button {
//     height: 24px;
//     padding: 0px 15px;
//   }
// }
/* 隐藏Webkit内核浏览器滚动条 */
.field-editor-list::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}
.splitter {
  height: 100%;
  // background-color: #fff;
  .pane-content {
    height: 100%;
    padding-top: 10px;
    position: relative;
  }
  .field-editor-list {
    width: 100%;
    height: calc(100% - 36px);
    // padding-bottom: 30px;
    // position: absolute;
    // height: 100%;
    // top: 40px;
    .field-editor-item {
      display: inline-grid;
      justify-items: center;
      width: 80px;
      height: 70px;
      position: relative;
      border-radius: 4px;
      text-align: center;
      margin: 0 10px 10px 0;
      padding: 5px;
      cursor: pointer;
      // &:hover {
      //   background: #262b32;
      // }
      // &.select {
      //   background: #262b32;
      // }
      .caption {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        text-overflow: ellipsis;
        // white-space: nowrap;
        word-break: break-all;
        line-height: 14px !important;
      }
      .custom-icon {
        color: @field_text_color;
        vertical-align: middle;
      }
      .params-close-icon {
        position: absolute;
        top: 0;
        right: 0;
        color: red;
        font-size: 18px;
        display: none;
      }
    }
    .field-editor-list-item {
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
    .field-editor-list-item:nth-child(1) {
      margin-top: 10px;
    }
  }
}
.pane-content {
  height: 100%;
  .title-content {
    position: absolute;
    top: 0;
    width: 100%;
    left: 0;
  }
  .editor-main-content {
    margin-top: 20px;
    padding-bottom: 5px;
    overflow-y: auto;
    height: calc(100% - 20px);
  }
  .editor-main-content::-webkit-scrollbar {
    display: none; /* Chrome/Safari */
  }
}
.list-title {
  text-align: center;
  font-size: 15px;
  font-weight: bold;
}
.list-caption {
  white-space: nowrap; /* 禁止换行 */
  overflow: hidden; /* 隐藏溢出内容 */
  text-overflow: ellipsis;
}
</style>
