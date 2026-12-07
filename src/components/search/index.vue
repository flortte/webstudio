<template>
  <div class="div-full">
    <Splitter
      class="splitter"
      size="60%"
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
            <div class="flex">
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
              <div class="search-input">
                <span>类别筛选：</span>
                <a-select
                  style="width: 100px"
                  size="small"
                  v-model:value="state.filterType"
                  allow-clear
                  @change="handleTypeSelect"
                >
                  <a-select-option
                    v-for="(item, key) in state.checkMappedTypeDatas"
                    :key="key"
                    :value="key"
                    >{{ item }}</a-select-option
                  >
                </a-select>
              </div>
              <!-- <div class="flex">
          <a-checkbox
            disabled
            :checked="state.searchInfo.caseSensitive"
            style="border: none"
            >区分大小写</a-checkbox
          >
          <a-checkbox
            disabled
            :checked="state.searchInfo.fullCharacterMatching"
            style="border: none"
            >全字匹配</a-checkbox
          >
          <a-checkbox
            disabled
            :checked="state.searchInfo.useRegularExpressions"
            style="border: none"
            >使用正则表达式</a-checkbox
          >
        </div> -->
            </div>
            <a-button
              type="primary"
              danger
              style="margin-left: 5px; height: 24px; padding: 0px 15px"
              @click="batchRemove"
              :disabled="calcRemoveBtnDisabled()"
              >删除</a-button
            >
          </div>
          <div id="transition-list" class="field-info-list p-t-7">
            <template v-if="state.displayMode === 'tiled'" key="tiled">
              <div
                v-for="(item, index) in state.tableData"
                :key="item?.item?.rid"
                :title="item?.name"
                :class="{
                  'field-item': state.displayMode === 'tiled',
                  select: item?.selected
                }"
                :style="getItemStyle(item?.item)"
                @mouseenter="handleMouseOver(item?.item, index)"
                @mouseleave="handleMouseLeave(item?.item, index)"
                @click="selectRow(item, true)"
                @dblclick="selectRow(item, true, 'dbClick')"
              >
                <div class="flex-between">
                  <div class="m-l-3 width-78 h-75">
                    <div style="margin: 10px 0 0 0">
                      <CustomIcon
                        class="custom-icon"
                        :name="
                          item.type === 'field'
                            ? getFieldIcon(item.item)
                            : getMenuIcon(item.type)
                        "
                        :fillColor="item.fillColor"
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
                      :span="9"
                      style="
                        padding-left: 12px;
                        font-size: 15px;
                        font-weight: bold;
                      "
                      >名称</a-col
                    >
                    <a-col :span="9" class="list-title" style="text-align: left"
                      >所在路径</a-col
                    >
                    <a-col :span="6" style="text-align: left" class="list-title"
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
                <div class="main-content">
                  <div
                    v-for="(item, index) in state.tableData"
                    :key="item?.item?.rid"
                    :title="item?.name"
                    class="field-list-item"
                    :class="{
                      select: item?.selected
                    }"
                    :style="getItemStyle"
                    @mouseenter="handleMouseOver(item?.item, index)"
                    @mouseleave="handleMouseLeave(item?.item, index)"
                    @click="selectRow(item, true)"
                    @dblclick="selectRow(item, true, 'dbClick')"
                  >
                    <a-row>
                      <a-col :span="9" style="padding-left: 8px">
                        <div style="display: flex; align-items: center">
                          <div style="margin-right: 5px">
                            <CustomIcon
                              class="custom-icon"
                              :name="
                                item.type === 'field'
                                  ? getFieldIcon(item.item)
                                  : getMenuIcon(item.type)
                              "
                              :fillColor="item.fillColor"
                              :size="24"
                            ></CustomIcon>
                          </div>
                          <div class="caption">
                            {{ item?.name }}
                          </div>
                        </div>
                      </a-col>
                      <a-col :span="9" class="caption" style="text-align: left">
                        {{ item.path }}
                      </a-col>
                      <a-col :span="6" style="text-align: left">{{
                        state.checkMappedTypeDatas[item.type]
                      }}</a-col>
                    </a-row>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </template>
        <template #right>
          <div style="height: 100%" v-if="state.bindCompData?.info">
            <component
              :is="currentComp"
              :key="componentKey"
              v-bind="state.bindCompData"
              @onUpdate="onUpdate"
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
  onMounted,
  watchEffect,
  nextTick,
  toRaw,
  createVNode,
  markRaw,
  computed,
  watch,
  onUnmounted
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal, TableColumnsType, theme } from 'ant-design-vue';
import {
  AccountSearchInfoDto,
  AccountDto,
  CatalogModuleInfoDto,
  BaseInfoDto
} from '@/model/account-model';
import { AccountCheckObjType } from '@/model/properties-model';
import { WithNil } from '@/model/basic-model';
import {
  BasicFormItemDto,
  AccountSearchMappedTypeDatas
} from '@/model/account-model';
import { isNil } from 'lodash-es';
import { AccountHelper } from '@/utils/account-helper';
import {
  CatalogInfoFormArray,
  DictionariesFieldInfoFormArray,
  DictionariesInfoDtoFormArray,
  FieldInfoFormArray,
  FillInfoFormArray,
  GroupInfoFormArray,
  LinkInfoFormArray,
  ModuleInfoFormArray,
  PermissionInfoFormArray,
  QueryInfoFormArray
} from '@/model/const/form';
import { ModuleInfoDto } from '@/model/account-model';
import { useAppStore } from '@/store/modules/app';
import {
  getMenuIcon,
  getFieldIcon,
  calcFillColorOnly
} from '@/model/const/tree';
import { klona } from 'klona';
import { ActivatedModuleType, ActivatedRouteType } from '#/menu';
import { displayListModeData } from '@/model/const/menu';

defineOptions({ name: 'search' });
const props = defineProps({
  searchInfo: {
    type: Object,
    default: {}
  }
});
const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const state = reactive<{
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  tableData: AccountSearchInfoDto[];
  cloneInfoData: AccountSearchInfoDto[];
  filterType: WithNil<AccountCheckObjType>;
  activatedType: WithNil<AccountCheckObjType>;
  selectedData: WithNil<AccountSearchInfoDto>;
  fieldFormArray: Record<string, BasicFormItemDto[][]>;
  fieldBelongModule: WithNil<ModuleInfoDto>;
  bindCompData: any;
  searchKey: WithNil<string>;
  listInfo: {
    elementsPerRow: number;
    totalRows: number;
    totalElements: number;
  };
  ctrlPressed: boolean;
  formArray: Record<string, BasicFormItemDto[][]>;
  updateTimeStamp: string;
  batchSelectDatas: AccountSearchInfoDto[];
  displayMode: 'tiled' | 'list';
  fieldDOMList: any;
  isBatchSelect: boolean;
  searchInfo: any;
  leftPaneSize: string;
  checkMappedTypeDatas: any;
}>({
  projectInfo: null,
  curModule: null,
  tableData: [],
  cloneInfoData: [],
  filterType: 'all',
  activatedType: null,
  selectedData: null,
  fieldFormArray: FieldInfoFormArray,
  fieldBelongModule: null,
  bindCompData: {},
  searchKey: null,
  listInfo: {
    elementsPerRow: 0,
    totalRows: 0,
    totalElements: 0
  },
  ctrlPressed: false,
  formArray: {},
  updateTimeStamp: Date.now().toLocaleString(),
  batchSelectDatas: [],
  displayMode: 'list', // list
  fieldDOMList: [],
  isBatchSelect: false,
  searchInfo: {
    caseSensitive: false,
    fullCharacterMatching: false,
    useRegularExpressions: false
  },
  leftPaneSize: '60%',
  checkMappedTypeDatas: AccountSearchMappedTypeDatas
});
const displayModeData = ref(displayListModeData);
const keyTimer = ref();
const selectTimer = ref();
const dbSelectTimer = ref();
const themeBtn = ref();
const currentComp = ref<any>(null);
const componentKey = computed(
  () => state.updateTimeStamp + state.activatedType
);
const projectInfo = computed(() => store.accountList[store.accountIndex]);
const cardHeight = computed(
  () =>
    // 'calc(100% - 62px)'
    // new-design:9
    'calc(100% - 70px)'
);
// 使用定时器检测长按状态
const intervalId = setInterval(() => {
  if (state.ctrlPressed) {
    console.log('检测到Ctrl键处于长按状态');
    // 这里可以执行长按时的操作
  }
}, 100);
const calcRemoveBtnDisabled = () => {
  if (state.batchSelectDatas.length > 1) {
    if (state.selectedData?.type !== state.batchSelectDatas[0]?.type) {
      return true;
    } else {
      return false;
    }
  } else {
    if (!state.selectedData || !state.batchSelectDatas.length) return true;
    else return false;
  }
};
const getItemStyle = (item: any) => {
  return {
    color: app.darkMode === 'light' ? '#272827' : '#e8e5df',
    fill: calcFillColorOnly(item)
  };
};
function calcItemFillColor(items: AccountSearchInfoDto[]) {
  if (items.length) {
    console.log('取消上个选中数据样式', items);
    // const className =
    //   state.displayMode === 'tiled' ? 'field-item' : 'field-list-item';
    items.forEach(e => {
      const dom: any = state.fieldDOMList[e.dataIndex! - 1];
      if (!dom) return;
      // dom.style.fill = calcFillColorOnly(e.item);
      // dom.style.color = app.darkMode === 'light' ? '#272827' : '#e8e5df';
      dom.style.backgroundColor = 'inherit';
      // e.fillColor = klona(dom.style.fill);
    });
  }
}
const calcSelectRowStyle = (record: any) => {
  // 让上一个选中行样式变回去
  console.log('calcItemFillColor', state.batchSelectDatas, state.selectedData);
  if (!state.ctrlPressed) {
    calcItemFillColor(
      state.batchSelectDatas.length > 1
        ? state.batchSelectDatas
        : state.selectedData
          ? [state.selectedData]
          : []
    );
  }
  if (
    record &&
    state.tableData.find(l => l.item.rid === record.item?.rid) &&
    state.fieldDOMList[record!.dataIndex! - 1]
  ) {
    state.fieldDOMList[record!.dataIndex! - 1].style.backgroundColor =
      app.darkMode === 'light' ? '#dbdfe3' : '#252F3D';
  }
  console.log('选中项', record, state.activatedType);
  record.selected = true;
  state.selectedData = record;
};
const selectRow = (
  record: AccountSearchInfoDto,
  isDebounce = false,
  mode: 'click' | 'dbClick' = 'click',
  changeSelect = false
) => {
  calcSelectRowStyle(record);
  clearTimeout(dbSelectTimer.value);
  //设置定时器
  dbSelectTimer.value = setTimeout(
    () => {
      const isSameType = record.type === state.activatedType;
      const pathData = AccountHelper.findNodeDataByPoint(
        record.path,
        projectInfo.value,
        false
      );
      const mappedDto: Record<any, string> = {
        fill: 'Fills',
        link: 'Links',
        query: 'Queries'
      };
      if (['fill', 'link', 'query'].includes(record.type)) {
        state.selectedData = record;
        state.selectedData.item =
          pathData?.customData[mappedDto[record.type]][record.index];
      } else if (record.type === 'field') {
        state.fieldBelongModule = AccountHelper.findNodeDataByPoint(
          record.path,
          projectInfo.value
        )?.customData;
      }
      if (!isSameType) {
        state.bindCompData = {};
      }
      if (!state.activatedType) {
        state.activatedType = record.type;
      }
      console.log(
        '根据是否长按ctrl筛选batchSelectDatas数据',
        state.ctrlPressed,
        state.selectedData
      );
      if (state.ctrlPressed) {
        if (!state.batchSelectDatas.length && state.selectedData) {
          state.batchSelectDatas.push(toRaw(state.selectedData));
        }
        if (state.batchSelectDatas.find(e => e.item.rid === record.item.rid)) {
          state.batchSelectDatas = state.batchSelectDatas.filter(
            e => e.item.rid !== record.item.rid
          );
          record.selected = false;
        } else {
          state.batchSelectDatas.push(toRaw(record));
        }
        if (record.type !== state.batchSelectDatas[0]?.type) {
          state.bindCompData = {};
          return;
        }
        const firstDto = state.batchSelectDatas[0];
        const addDto = klona(record);
        console.log(
          '多选前的formArray',
          addDto,
          firstDto,
          state.formArray,
          state.batchSelectDatas
        );

        const bindCompData = AccountHelper.filterFormArrayByType(
          state.activatedType as ActivatedModuleType,
          state.formArray,
          {
            addDto: addDto?.item,
            firstDto: firstDto?.item,
            bindCompData: {
              info: state.selectedData,
              formArray: state.formArray,
              isBatchSelect: true,
              batchSelectDatas: state.batchSelectDatas,
              moduleInfo: state.fieldBelongModule
            },
            selectedDatas: state.batchSelectDatas.map(e => e.item)
          },
          'search'
        );
        state.formArray = bindCompData.formArray;
        // 控制一定是选中的第一个字段
        state.selectedData = firstDto;
        console.log('多选后的formArray', state.formArray, bindCompData);
      } else {
        state.tableData.forEach(e => {
          if (e.item.rid !== record.item.rid) {
            e.selected = false;
          }
        });
        state.batchSelectDatas = [toRaw(record)];
        state.formArray = {};
      }
      state.isBatchSelect = state.batchSelectDatas.length > 1;
      state.selectedData.mode = mode;
      console.log(
        '---------当前是否长按ctrl------------',
        state.ctrlPressed,
        state.activatedType,
        state.formArray,
        state.batchSelectDatas
      );
      if (isSameType && state.bindCompData) {
        state.bindCompData.info = {};
      }
      if (
        !['dictionaries', 'dictionaries-field', 'catalog'].includes(record.type)
      ) {
        const curModule = CatalogModuleInfoDto.create();
        curModule.type = 'update';
        curModule.module = toRaw(pathData?.customData);
        curModule.catalogIndex = pathData?.parentIndex || 0;
        curModule.moduleIndex = pathData?.index || 0;
        console.log('选中行模块信息', record, pathData, curModule);
        store.storeSearchModule(curModule);
      }
      console.log('选中行数据', state.selectedData);
      if (isDebounce) {
        clearTimeout(selectTimer.value);
        //设置定时器
        selectTimer.value = setTimeout(
          () => {
            state.activatedType = record.type;
            dynamicGetComp(isSameType, record, pathData);
          },
          state.ctrlPressed ? 0 : 200
        );
      } else {
        state.activatedType = record.type;
        dynamicGetComp(isSameType, record, pathData);
      }
    },
    mode === 'click' && !state.ctrlPressed ? 400 : 0
  );
};
const dynamicGetComp = (isSameType: boolean, record: any, pathData: any) => {
  getCurrentComponent(isSameType)
    .then(res => {
      console.log('动态组件加载完成', res);
      // if (state.activatedType === 'field') {
      //   state.fieldFormArray = FieldInfoFormArray;
      // } else {
      //   state.fieldFormArray = DictionariesFieldInfoFormArray;
      // }
    })
    .catch(err => {
      console.error(err);
    });
};
const debounceCountRows = () => {
  clearTimeout(keyTimer.value);
  //设置定时器
  keyTimer.value = setTimeout(() => {
    if (state.displayMode === 'tiled') {
      const groups = document.getElementById('transition-list');
      AccountHelper.countElementsPerLine(groups, state.listInfo);
    } else {
      state.listInfo = {
        elementsPerRow: 1,
        totalRows: state.tableData.length,
        totalElements: state.tableData.length
      };
    }
  }, 500);
};
const getCurrentComponent = async (isSameType: boolean = false) => {
  let targetComp = null;
  if (!state.selectedData) {
    currentComp.value = null;
    return;
  }
  console.log(
    '当前显示卡片组件切换前',
    state.selectedData,
    state.bindCompData,
    state.activatedType,
    isSameType
  );
  switch (state.activatedType) {
    case 'dictionaries':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/DictionariesInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray = klona(DictionariesInfoDtoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          return dto;
        })
      };
      break;
    case 'catalog':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/CatalogInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray = klona(CatalogInfoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          return dto;
        })
      };
      break;
    case 'module':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/ModuleInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray = klona(ModuleInfoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        mode: 'edit',
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          dto.parentIndex = e.parentIndex;
          return dto;
        })
      };
      break;
    case 'group':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/GroupInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray = klona(GroupInfoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          dto.parentIndex = e.parentIndex;
          dto.moIndex = e.moIndex;
          dto.caIndex = e.caIndex;
          return dto;
        })
      };
      break;
    case 'field':
    case 'dictionaries-field':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/FieldInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray =
          state.activatedType === 'field'
            ? klona(FieldInfoFormArray)
            : klona(DictionariesFieldInfoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        type:
          state.activatedType === 'dictionaries-field'
            ? 'dictionaries'
            : 'module',
        moduleInfo: state.fieldBelongModule,
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          dto.parentIndex = e.parentIndex;
          dto.moIndex = e.moIndex;
          dto.caIndex = e.caIndex;
          return dto;
        })
      };
      break;
    case 'fill':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/FillInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray = klona(FillInfoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          dto.parentIndex = e.parentIndex;
          dto.moIndex = e.moIndex;
          dto.caIndex = e.caIndex;
          return dto;
        })
      };
      break;
    case 'link':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/LinkInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray = klona(LinkInfoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          dto.parentIndex = e.parentIndex;
          dto.moIndex = e.moIndex;
          dto.caIndex = e.caIndex;
          return dto;
        })
      };
      break;
    case 'query':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/QueryInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray = klona(QueryInfoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          dto.parentIndex = e.parentIndex;
          dto.moIndex = e.moIndex;
          dto.caIndex = e.caIndex;
          return dto;
        })
      };
      break;
    case 'permission':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/PermissionInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray = klona(PermissionInfoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          return dto;
        })
      };
      break;
    case 'language':
      if (!isSameType) {
        targetComp = markRaw(
          (await import('@/components/info/LanguageInfo.vue')).default
        );
      }
      if (!state.formArray?.Base) {
        state.formArray = klona(PermissionInfoFormArray);
      }
      state.bindCompData = {
        info: state.selectedData,
        formArray: state.formArray,
        cardHeight: cardHeight,
        isBatchSelect: state.isBatchSelect,
        batchSelectDatas: state.batchSelectDatas.map(e => {
          const dto = e.item;
          dto.index = e.index;
          return dto;
        })
      };
      break;
    default:
      targetComp = null;
      state.bindCompData = {};
      break;
  }
  if (targetComp) {
    currentComp.value = targetComp;
  }
  // state.updateTimeStamp = Date.now().toLocaleString();
  console.log('当前显示卡片组件切换后', state.bindCompData, currentComp.value);
};
const keydownSaveListener = (e: any) => {
  if (navigator.platform.match('Mac') ? e.metaKey : e.ctrlKey) {
    //避免触发浏览器保存网页操作
    // e.preventDefault();
    // console.log('触发ctrl', e);
    state.ctrlPressed = true;
  }
  // 如果事件目标是输入框或文本域，则不做处理
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
    return;
  }
  if (['ArrowDown', 'ArrowUp', 'PageUp', 'PageDown', 'Space'].includes(e.key)) {
    e.preventDefault();
  }
  switch (e.keyCode) {
    case 37:
      if (state.selectedData) {
        let nextItem: any = null;
        let nextIndex: any = null;
        if (!isNil(state.selectedData.dataIndex)) {
          if (state.selectedData.dataIndex - 1 === 0) {
            nextIndex = state.tableData.length - 1;
          } else {
            nextIndex = state.selectedData.dataIndex - 2;
          }
          const nextData = state.tableData[nextIndex];
          // calcSelectRowStyle(nextData);
          selectRow(nextData, true, 'click', true);
          console.log('左键被按下', nextData);
        }
      }
      break;
    case 38:
      // 在这里执行上键触发的逻辑
      if (state.selectedData) {
        let nextItem: any = null;
        let nextIndex: any = null;
        if (!isNil(state.selectedData.dataIndex)) {
          if (
            state.selectedData.dataIndex - 1 >=
            state.listInfo.elementsPerRow
          ) {
            nextIndex =
              state.selectedData.dataIndex - 1 - state.listInfo.elementsPerRow;
            const nextData = state.tableData[nextIndex];
            // calcSelectRowStyle(nextData);
            selectRow(nextData, true, 'click', true);
            console.log('上键被按下', nextData);
          }
        }
      }
      break;
    case 39:
      if (state.selectedData) {
        let nextItem: any = null;
        let nextIndex: any = null;
        if (!isNil(state.selectedData.dataIndex)) {
          if (state.selectedData.dataIndex - 1 === state.tableData.length - 1) {
            nextIndex = 0;
          } else {
            nextIndex = state.selectedData.dataIndex;
          }
          const nextData = state.tableData[nextIndex];
          // calcSelectRowStyle(nextData);
          selectRow(nextData, true, 'click', true);
          console.log('右键被按下', nextData);
        }
      }
      break;
    case 40:
      console.log('下键被按下', state.selectedData, state.listInfo);
      // 在这里执行下键触发的逻辑
      if (state.selectedData) {
        let nextItem: any = null;
        let nextIndex: any = null;
        if (
          !isNil(state.selectedData.dataIndex) &&
          state.listInfo.totalElements - (state.selectedData.dataIndex - 1) >
            state.listInfo.elementsPerRow
        ) {
          nextIndex =
            state.selectedData.dataIndex - 1 + state.listInfo.elementsPerRow;
          const nextData = state.tableData[nextIndex];
          console.log('下级数据', nextData);
          // calcSelectRowStyle(nextData);
          selectRow(nextData, true, 'click', true);
        }
      }
      break;
    default:
      break;
  }
};
const keyupSaveListener = (e: any) => {
  console.log('Ctrl键已释放', e);
  if (e.key === 'Control' || e.key === 'Meta') {
    setTimeout(() => {
      state.ctrlPressed = false;
    }, 50);
  }
  clearInterval(intervalId);
};
const handleKeyEvent = () => {
  state.ctrlPressed = false;
  clearInterval(intervalId);
};
const onUpdateFieldDOMList = () => {
  setTimeout(() => {
    const className =
      state.displayMode === 'tiled' ? 'field-item' : 'field-list-item';
    state.fieldDOMList = document.getElementsByClassName(className);
    // console.log('获取list列表样式', state.fieldDOMList);
    Array.prototype.forEach.call(state.fieldDOMList, e => {
      e.style.fill = app.darkMode === 'light' ? '#333333' : '#e8e5df';
      e.style.color = app.darkMode === 'light' ? '#272827' : '#e8e5df';
      e.style.backgroundColor = 'inherit';
    });
    state.tableData.forEach((e, i) => {
      if (
        (state.batchSelectDatas.length > 1 &&
          state.batchSelectDatas.find(d => d.item?.rid === e.item?.rid)) ||
        e.item?.rid === state.selectedData?.item?.rid
      ) {
        state.fieldDOMList[i].style.backgroundColor =
          app.darkMode === 'light' ? '#dbdfe3' : '#252F3D';
      }
      e.dataIndex = i + 1;
      e.fillColor = calcFillColorOnly(e.item);
      state.fieldDOMList[i].style.fill = e.fillColor;
    });
  }, 50);
};
const themeChangeListener = () => {
  onUpdateFieldDOMList();
};
onMounted(() => {
  state.checkMappedTypeDatas = Object.keys(AccountSearchMappedTypeDatas).reduce(
    (acc, key) => {
      if (key !== 'model') {
        // 检查值是否为null或undefined
        acc[key] = AccountSearchMappedTypeDatas[key];
      }
      return acc;
    },
    {}
  );
  themeBtn.value = document.getElementById('theme-button');
  themeBtn.value?.addEventListener('click', themeChangeListener);
  document.addEventListener('keydown', keydownSaveListener);
  // 释放时清除标志
  document.addEventListener('keyup', keyupSaveListener);
  window.addEventListener('blur', handleKeyEvent);
});
const judgeEqual = (obj1: any, obj2: any) => {
  let isUpdate = false;
  Object.entries(obj1).forEach(([key, value]) => {
    if (obj1[key] !== obj2[key]) {
      isUpdate = true;
    }
  });
  return isUpdate;
};
watchEffect(
  () => {
    // state.projectInfo = klona(store.accountList[store.accountIndex]);
    if (
      state.searchKey !== route.params.key ||
      judgeEqual(state.searchInfo, store.searchInfo)
    ) {
      state.searchInfo = klona(store.searchInfo) || {
        caseSensitive: false,
        fullCharacterMatching: false,
        useRegularExpressions: false
      };
      console.log('查询内容变化', state.searchInfo);
      state.bindCompData = {};
      state.activatedType = null;
      initMajorData();
      getCurrentComponent();
      onUpdateFieldDOMList();
      debounceCountRows();
      state.searchKey = state.searchInfo.value as string;
    }
    console.log('账套数据监听并更新', state.searchInfo);
  },
  {
    flush: 'post',
    onTrigger(e) {
      // 所追踪数据更改时触发
      console.log('Search所追踪数据更改时触发', e);
    }
  }
);
function onSplitterSizeChange(size: string) {
  // state.leftPaneSize = size;
  // console.log('触发分割器调整', state.leftPaneSize);
  if (state.displayMode === 'tiled') {
    debounceCountRows();
  }
}
function initMajorData(update = false) {
  if (!projectInfo.value) return;
  // state.bindCompData = {};
  // const newProjectInfo = klona(store.accountList[store.accountIndex]);
  setTimeout(
    () => {
      // if (update) {
      //   state.tableData = AccountHelper.accountSearch(
      //     newProjectInfo,
      //     state.searchInfo.value as string,
      //     state.searchInfo
      //   );
      // } else {
      state.tableData = AccountHelper.accountSearch(
        projectInfo.value,
        state.searchInfo.value as string,
        state.searchInfo
      );
      // }
      state.tableData.forEach((e: any, i) => {
        e.dataIndex = i + 1;
        e.selected = state.isBatchSelect
          ? state.batchSelectDatas?.find(d => d.item.rid === e.item.rid)
          : state.selectedData?.item?.rid === e.item.rid;
        e.item = toRaw(e.item);
      });
      // (globalLoading?.loadingInstance as any)?.close();
      state.cloneInfoData = klona(state.tableData);
      if (state.filterType !== 'all') {
        state.tableData = state.cloneInfoData.filter(
          e => e.type === state.filterType
        );
      }
      console.log('账套搜索结果', projectInfo.value, state.tableData);
      if (!state.tableData.length) {
        state.selectedData = null;
        currentComp.value = null;
      }
    },
    update ? 200 : 0
  );
}
function handleTypeSelect(key: any, item: WithNil<string>) {
  if (!projectInfo.value) return;
  if (key && key !== 'all') {
    state.tableData = state.cloneInfoData.filter(e => e.type === key);
  } else {
    state.tableData = AccountHelper.accountSearch(
      projectInfo.value,
      state.searchInfo.value as string,
      state.searchInfo
    );
  }
  state.tableData.forEach((e: any, i) => {
    e.dataIndex = i + 1;
    if (state.selectedData && e.item.rid === state.selectedData.item?.rid) {
      state.selectedData.dataIndex = i + 1;
    }
  });
  console.log('过滤后的搜索结果', state.selectedData, state.tableData);
  debounceCountRows();
  onUpdateFieldDOMList();
}
const handleMouseOver = (item: BaseInfoDto, index: number) => {
  if (
    !state.fieldDOMList[index] ||
    (state.batchSelectDatas.length > 1 &&
      state.batchSelectDatas.find(e => e.item?.rid === item.rid)) ||
    item?.rid === state.selectedData?.item?.rid
  )
    return;
  state.fieldDOMList[index].style.backgroundColor =
    app.darkMode === 'light' ? '#e8eaec' : '#262b32';
  // state.fieldDOMList[index].style.fill = '#333333';
  // state.fieldDOMList[index].style.color = '#272827';
};
const handleMouseLeave = (item: BaseInfoDto, index: number) => {
  if (
    !state.fieldDOMList[index] ||
    (state.batchSelectDatas.length > 1 &&
      state.batchSelectDatas.find(e => e.item?.rid === item.rid)) ||
    item?.rid === state.selectedData?.item?.rid
  )
    return;
  state.fieldDOMList[index].style.backgroundColor = 'inherit';
  // state.fieldDOMList[index].style.fill = calcFillColorOnly(item);
  // state.fieldDOMList[index].style.color =
  //   app.darkMode === 'light' ? '#272827' : '#e8e5df';
  // item.fillColor = klona(state.fieldDOMList[index].style.fill);
};
function batchRemove() {
  Modal.confirm({
    title: '删除数据',
    content: '是否确认删除选中数据？',
    onOk: () => {
      let checkedDatas =
        state.batchSelectDatas.length > 1
          ? state.batchSelectDatas.map(e => {
              const dto = e.item;
              dto.index = e.index;
              dto.parentIndex = e.parentIndex;
              dto.moIndex = e.moIndex;
              dto.caIndex = e.caIndex;
              return dto;
            })
          : state.selectedData && state.selectedData.item
            ? [state.selectedData.item]
            : [];
      // state.projectInfo = klona(store.accountList[store.accountIndex]);
      console.log('勾选数据', checkedDatas);
      checkedDatas.forEach(e => {
        switch (state.activatedType) {
          case 'catalog':
            projectInfo.value!.catalogs = projectInfo
              .value!.catalogs.filter(d => d.rid !== e.rid)
              .map(m => toRaw(m));
            break;
          case 'module':
            projectInfo.value!.catalogs[e.parentIndex].modules = projectInfo
              .value!.catalogs[
                e.parentIndex
              ].modules.filter(d => d.rid !== e.rid)
              .map(m => toRaw(m));
            break;
          case 'group':
            projectInfo.value!.catalogs[e.parentIndex].modules[
              e.moIndex
            ].groups = projectInfo
              .value!.catalogs[
                e.parentIndex
              ].modules[e.moIndex].groups.filter(d => d.rid !== e.rid)
              .map(m => toRaw(m));
            break;
          case 'field':
            projectInfo.value!.catalogs[e.caIndex].modules[e.moIndex].groups[
              e.parentIndex
            ].fields = projectInfo
              .value!.catalogs[
                e.caIndex
              ].modules[e.moIndex].groups[e.parentIndex].fields.filter(d => d.rid !== e.rid)
              .map(m => toRaw(m));
            break;
          case 'dictionaries':
            projectInfo.value!.dictionaries = projectInfo
              .value!.dictionaries.filter(d => d.rid !== e.rid)
              .map(m => toRaw(m));
            break;
          case 'dictionaries-field':
            projectInfo.value!.dictionaries[e.parentIndex].fields = projectInfo
              .value!.dictionaries[
                e.parentIndex
              ].fields.filter(d => d.rid !== e.rid)
              .map(m => toRaw(m));
            break;
          case 'fill':
            projectInfo.value!.catalogs[e.caIndex].modules[e.moIndex].Fills =
              projectInfo
                .value!.catalogs[
                  e.caIndex
                ].modules[e.moIndex].Fills.filter(d => d.rid !== e.rid)
                .map(m => toRaw(m));
            break;
          case 'link':
            projectInfo.value!.catalogs[e.caIndex].modules[e.moIndex].Links =
              projectInfo
                .value!.catalogs[
                  e.caIndex
                ].modules[e.moIndex].Links.filter(d => d.rid !== e.rid)
                .map(m => toRaw(m));
            break;
          case 'query':
            projectInfo.value!.catalogs[e.caIndex].modules[e.moIndex].Queries =
              projectInfo
                .value!.catalogs[
                  e.caIndex
                ].modules[e.moIndex].Queries.filter(d => d.rid !== e.rid)
                .map(m => toRaw(m));
            break;
          case 'permission':
            projectInfo.value!.permissions = projectInfo
              .value!.permissions.filter(d => d.rid !== e.rid)
              .map(m => toRaw(m));
            break;
          case 'language':
            projectInfo.value!.language_resources = projectInfo
              .value!.language_resources.filter(d => d.rid !== e.rid)
              .map(m => toRaw(m));
            break;
          default:
            break;
        }
      });
      console.log('过滤后账套数据', projectInfo.value);
      store.setAccountList('set', projectInfo.value);
      state.batchSelectDatas = [];
      message.success(
        `${state.batchSelectDatas.length > 1 ? '批量' : ''}删除成功！`
      );
      state.bindCompData = {};
      initMajorData();
    }
  });
}
function onUpdate(formValue: any, selectedDatas: any[]) {
  // setTimeout(() => {
  console.log('数据更新', formValue, selectedDatas);
  if (!projectInfo.value) return;
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  initMajorData(true);
  if (state.filterType !== 'all') {
    state.tableData = state.cloneInfoData.filter(
      e => e.type === state.filterType
    );
  }
  state.tableData.forEach((e: any, i) => {
    e.dataIndex = i + 1;
    if (state.selectedData && e.item.rid === state.selectedData.item?.rid) {
      state.selectedData.dataIndex = i + 1;
    }
  });
  debounceCountRows();
  onUpdateFieldDOMList();
  console.log(
    '再次校验数据',
    state.isBatchSelect,
    state.selectedData,
    state.tableData
  );
  // }, 100);
}
onUnmounted(() => {
  themeBtn.value?.removeEventListener('click', themeChangeListener);
  // 其余事件解绑逻辑不变
  // 兜底清空所有未执行完的定时器，避免延迟回调残留
  clearTimeout(keyTimer.value);
  clearTimeout(selectTimer.value);
  clearTimeout(dbSelectTimer.value);
  // 清空所有大对象引用，帮助GC快速回收
  state.tableData = [];
  state.cloneInfoData = [];
  themeBtn.value = null;
  currentComp.value = null;
  document.removeEventListener('keydown', keydownSaveListener);
  document.removeEventListener('keyup', keyupSaveListener);
  window.removeEventListener('blur', handleKeyEvent);
});
</script>
<style scoped lang="less">
:deep(.ant-table-cell .ant-checkbox-wrapper) {
  border: none;
  margin: 0 auto;
  justify-content: center;
}
:deep(.ant-pagination-total-text) {
  position: absolute;
  left: 0px;
}
// :deep(.ant-segmented) {
//   background-color: #f5f5f5;
// }
.head-area {
  display: flex;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  padding: 0 10px 0 10px;
}
.search-input {
  display: flex;
  align-items: center;
  margin: 0 10px;
}
.splitter {
  // height: 90vh;
  // new-design:7
  height: 100%;
  .pane-content {
    height: 100%;
    .title-content {
      position: absolute;
      top: 40px;
      width: 100%;
      left: 0;
    }
    .main-content {
      margin-top: 20px;
      // padding-bottom: 20px;
      // height: 100%;
      // new-design:8
      height: calc(100% - 35px);
      overflow-y: auto;
    }
    .main-content::-webkit-scrollbar {
      display: none; /* Chrome/Safari */
    }
  }
}
.field-info-list {
  height: calc(100% - 70px);
  margin-top: 12px;
  min-height: 150px;
  // overflow-y: auto;
  .field-item {
    color: @field_text_color;
    width: 95px;
    height: 80px;
    display: inline-block;
    // justify-items: center;
    // align-content: space-evenly;
    position: relative;
    border-radius: 4px;
    text-align: center;
    margin: 0 10px 10px 0;
    // line-height: 35px;
    padding: 0 5px;
    cursor: pointer;
    user-select: none;
    &:hover {
      // background: #262b32;
      box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    }
    &.select {
      background: #dbdfe3;
    }
    .custom-icon {
      color: @field_text_color;
      vertical-align: middle;
    }

    &.bold {
      font-weight: bold;
      font-size: 20px;
    }
  }
}
/* 隐藏Webkit内核浏览器滚动条 */
.field-info-list::-webkit-scrollbar {
  display: none; /* Chrome/Safari */
}
.caption {
  white-space: nowrap; /* 禁止换行 */
  overflow: hidden; /* 隐藏溢出内容 */
  text-overflow: ellipsis;
}
.list-title {
  text-align: center;
  font-size: 15px;
  font-weight: bold;
}
.field-list-item {
  position: relative;
  color: #1b1b1b;
  border-radius: 4px;
  text-align: center;
  margin: 0 0 5px 0;
  // line-height: 35px;
  padding: 0 5px;
  cursor: pointer;
  user-select: none;
  &:hover {
    // background: #262b32;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  }
  &.select {
    background: #dbdfe3;
  }

  .custom-icon {
    color: @field_text_color;
    vertical-align: middle;
    margin-right: 8px;
  }
}
.field-list-item:nth-child(1) {
  margin-top: 10px;
}
</style>
