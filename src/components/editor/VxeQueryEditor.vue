<template>
  <div>
    <a-modal
      ref="editModalRef"
      :width="state.isFullscreen ? '100vw' : '58vw'"
      title="查询编辑器"
      v-model:open="state.open"
      :destroy-on-close="true"
      :maskClosable="false"
      :wrap-style="{ overflow: 'hidden' }"
      :bodyStyle="state.bodyStyle"
      :style="state.overlayStyle"
      :centered="true"
      @ok="goBackSave"
      @cancel="goBackOnly"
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
          <CloseOutlined @click="goBackOnly" />
        </div>
      </template>
      <a-form
        v-if="state.queryInfo.properties"
        id="selectTypeForm"
        ref="formRef"
        name="edit"
        :model="state.queryInfo.properties"
        layout="vertical"
      >
        <a-form-item name="type" label="类别">
          <a-radio-group
            v-model:value="state.selectType"
            :options="types"
            @change="onRadioChange"
          />
        </a-form-item>
      </a-form>
      <div
        v-if="state.selectType !== 'None'"
        style="width: 100%"
        class="flex-between m-b-5"
        id="flex-div"
      >
        <div>
          <span>链接模块：</span>
          <a-select
            style="width: 200px"
            v-model:value="state.queryInfo.properties.data_link.module"
            placeholder="选择模块"
            allow-clear
            show-search
            :filter-option="filterModuleOption"
          >
            <a-select-opt-group
              v-for="item in state.fieldList"
              :key="item.Value"
              :label="item.Text"
            >
              <a-select-option
                v-for="mo in item.children"
                :key="mo.Value"
                :value="mo.Text"
                >{{ mo.Text }}</a-select-option
              >
            </a-select-opt-group>
          </a-select>
          <span style="margin-left: 5px" v-if="state.selectType === 'SQLScript'"
            >字段：</span
          >
          <a-auto-complete
            style="width: 200px"
            v-if="state.selectType === 'SQLScript'"
            v-model:value="state.queryInfo.properties.data_link.field_name"
            :options="state.autoParseItems"
            placeholder="请输入或选择字段"
            :filter-option="filterOption"
            allow-clear
          />
        </div>
        <div class="flex">
          <a-button-group size="small">
            <a-tooltip title="添加行">
              <a-button
                size="small"
                :style="{
                  backgroundColor: 'transparent',
                  borderColor: token.colorBorder,
                  color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                  fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
                }"
                class="special-button"
                @click="addRow"
                ><CustomIcon :name="'md-add'" size="18"></CustomIcon
              ></a-button>
            </a-tooltip>
            <a-tooltip title="删除行">
              <a-button
                size="small"
                :style="{
                  backgroundColor: 'transparent',
                  borderColor: token.colorBorder,
                  color: app.darkMode === 'light' ? '#252B3A' : '#ffffff',
                  fill: app.darkMode === 'light' ? '#252B3A' : '#ffffff'
                }"
                class="special-button"
                @click="removeRow"
                ><CustomIcon :name="'md-remove'" size="18"></CustomIcon
              ></a-button>
            </a-tooltip>
            <a-tooltip
              title="批量删除"
              v-if="state.outputsList.length && state.selectedRowKeys.length"
            >
              <a-button
                size="small"
                class="special-button"
                type="primary"
                danger
                @click="batchRemoveRow"
                ><DeleteOutlined
              /></a-button>
            </a-tooltip>
          </a-button-group>
        </div>
      </div>
      <vxe-table
        v-if="state.selectType !== 'None'"
        ref="tableRef"
        border
        auto-resize
        show-overflow
        show-header-overflow
        :height="state.tableHeight"
        size="mini"
        :column-config="{ resizable: true }"
        :row-config="{ drag: true, isCurrent: true }"
        :edit-config="{ mode: 'cell', trigger: 'click' }"
        :checkbox-config="{ highlight: true }"
        :virtual-x-config="{ enabled: true, gt: 0 }"
        :virtual-y-config="{ enabled: true, gt: 0 }"
        :data="state.outputsList"
        @checkbox-change="onSelectChange"
        @checkbox-all="onSelectAllChange"
        @current-row-change="currentRowChangeEvent"
        @row-dragend="rowDragendEvent"
      >
        <vxe-column
          type="checkbox"
          width="30"
          fixed="left"
          align="center"
        ></vxe-column>
        <vxe-column
          field="operation"
          width="20"
          fixed="left"
          align="center"
          drag-sort
        >
          <a-tooltip title="按住拖拽行">
            <!-- <HolderOutlined class="handler" /> -->
          </a-tooltip>
        </vxe-column>
        <vxe-column
          field="field_name"
          title="字段名"
          min-width="160"
          :edit-render="{}"
        >
          <template #edit="{ row, rowIndex }">
            <a-input-group
              compact
              style="display: flex"
              v-if="state.selectType === 'Expression'"
            >
              <a-input
                style="font-size: 12px"
                v-model:value="row.field_name"
                allow-clear
                :bordered="false"
                @blur="onBlurChange(row)"
              ></a-input>
              <a-button
                type="link"
                @click="openSelectModal('field_name', rowIndex, row)"
              >
                <template #icon><EllipsisOutlined /></template>
              </a-button>
            </a-input-group>
            <a-auto-complete
              v-else
              allow-clear
              size="small"
              style="width: 100%; font-size: 12px"
              v-model:value="row.field_name"
              :options="state.autoParseItems"
              :popupClassName="'vxe-table--ignore-clear'"
              placeholder="请输入或选择字段"
              :filter-option="filterOption"
              @select="onSelectAutoComplete"
              @clear="onSelectAutoComplete"
              @change="onSelectAutoComplete"
              @dropdownVisibleChange="onDropdownVisibleChange"
            />
          </template>
          <template #default="{ row }">
            <span
              :class="
                calcErrorField('field_name', row.field_name) ? 'error-data' : ''
              "
              >{{ row.field_name }}</span
            >
          </template>
        </vxe-column>
        <vxe-column
          field="data_type"
          title="数据类型"
          min-width="80"
          :edit-render="{}"
        >
          <template #edit="{ row, rowIndex }">
            <vxe-select
              clearable
              v-model="row.data_type"
              :options="constantState['data_type']"
            ></vxe-select>
          </template>
          <template #default="{ row }">
            <span>{{ state.translateDatas[row.data_type] }}</span>
          </template>
        </vxe-column>
        <vxe-column
          field="join_conditions"
          title="外联条件"
          min-width="100"
          :visible="state.selectType === 'Expression'"
          :edit-render="{}"
        >
          <template #edit="{ row, rowIndex }">
            <a-input-group compact style="display: flex">
              <a-input
                style="font-size: 12px"
                size="small"
                :bordered="false"
                v-model:value="row.join_conditions"
                allow-clear
                @blur="onBlurChange(row)"
              ></a-input>
              <a-button
                type="link"
                @click="openSelectModal('join_conditions', rowIndex, row)"
              >
                <template #icon><EllipsisOutlined /></template>
              </a-button>
            </a-input-group>
          </template>
          <template #default="{ row }">
            <span
              :class="
                calcErrorField('join_conditions', row.join_conditions)
                  ? 'error-data'
                  : ''
              "
              >{{ row.join_conditions }}</span
            >
          </template>
        </vxe-column>
        <vxe-column
          field="sort_kind"
          title="排序"
          min-width="60"
          :visible="state.selectType === 'Expression'"
          :edit-render="{}"
        >
          <template #edit="{ row, rowIndex }">
            <vxe-select
              clearable
              v-model="row.sort_kind"
              :options="constantState['sort_kind']"
            ></vxe-select>
          </template>
          <template #default="{ row }">
            <span>{{ SortKindMapDatas[row.sort_kind] }}</span>
          </template>
        </vxe-column>
        <vxe-column
          field="summary"
          title="算法"
          min-width="60"
          :visible="state.selectType === 'Expression'"
          :edit-render="{}"
        >
          <template #edit="{ row, rowIndex }">
            <vxe-select
              clearable
              v-model="row.summary"
              :options="constantState['summary']"
            ></vxe-select>
          </template>
          <template #default="{ row }">
            <span>{{ SummaryMapDatas[row.summary] }}</span>
          </template>
        </vxe-column>
        <vxe-column
          field="visible"
          title="可见"
          min-width="60"
          :edit-render="{}"
        >
          <template #edit="{ row }">
            <a-switch size="small" v-model:checked="row.visible" />
          </template>
          <template #default="{ row }">
            <span>{{ row.visible ? "是" : "否" }}</span>
          </template>
        </vxe-column>
        <vxe-column field="width" title="宽度" min-width="70" :edit-render="{}">
          <template #edit="{ row }">
            <vxe-number-input :min="1" v-model="row.width"></vxe-number-input>
          </template>
          <template #default="{ row }">
            <span>{{ row.width }}</span>
          </template>
        </vxe-column>
        <vxe-column
          field="footer_summary"
          title="页脚合计"
          min-width="80"
          :edit-render="{}"
        >
          <template #edit="{ row, rowIndex }">
            <vxe-select
              clearable
              v-model="row.footer_summary"
              :options="constantState['summary']"
            ></vxe-select>
          </template>
          <template #default="{ row }">
            <span>{{ SummaryMapDatas[row.footer_summary] }}</span>
          </template>
        </vxe-column>
        <vxe-column
          field="display_format"
          title="显示格式"
          min-width="80"
          :edit-render="{}"
        >
          <template #edit="{ row, rowIndex }">
            <vxe-input v-model="row.display_format"></vxe-input>
          </template>
          <template #default="{ row }">
            <span>{{ row.display_format }}</span>
          </template>
        </vxe-column>
        <vxe-column
          field="name"
          title="标签"
          min-width="100"
          :visible="state.selectType === 'SQLScript'"
          :edit-render="{}"
        >
          <template #edit="{ row, rowIndex }">
            <vxe-input v-model="row.name"></vxe-input>
          </template>
          <template #default="{ row }">
            <span>{{ row.name }}</span>
          </template>
        </vxe-column>
        <template v-for="(col, i) in state.titleLanguages" :key="col.dataIndex">
          <vxe-column
            :field="col.dataIndex"
            :title="col.title"
            min-width="120"
            :visible="state.selectType === 'SQLScript'"
            :edit-render="{}"
          >
            <template #edit="{ row, rowIndex }">
              <vxe-input v-model="row.languages[col.dataIndex]"></vxe-input>
            </template>
            <template #default="{ row }">
              <span>{{ row.languages[col.dataIndex] }}</span>
            </template>
          </vxe-column>
        </template>
      </vxe-table>
      <InsertArgument
        v-if="state.selectType !== 'None'"
        :type="'dynamic'"
        :textareaRef="'conditionsRef'"
        :value="
          state.queryInfo.properties[
            state.selectType === 'Expression' ? 'conditions' : 'sql'
          ]
        "
        :curModule="curModule"
        :specifyModules="specifyModules"
        :insertFieldsVisible="state.selectType === 'Expression'"
        :hasSqlParams="state.selectType === 'SQLScript'"
        :insertHashVisible="true"
        :insertFunctionsVisible="true"
        :isFullscreen="state.isFullscreen"
        @onValueChange="handleSqlChange($event, 'dynamic')"
        @onInsertValueChange="onInsertValueChange($event, 'dynamic')"
      >
      </InsertArgument>
    </a-modal>
    <!-- 外联条件编辑器 -->
    <a-modal
      v-if="state.curRowData"
      ref="modalRef"
      width="40vw"
      title="外联条件编辑器"
      v-model:open="state.isShowJoinConditionsModal"
      :destroy-on-close="true"
      :wrap-style="{ overflow: 'hidden' }"
      @ok="saveJoinConditions"
    >
      <InsertArgument
        :type="'join-conditions'"
        :insertFieldsVisible="false"
        :allowDataType="[]"
        :value="state.outputsList[state.curRowData.index].join_conditions"
        @onValueChange="handleSqlChange($event, 'join-conditions')"
        @onInsertValueChange="onInsertValueChange($event, 'join-conditions')"
      >
        <a-button style="float: right; margin-bottom: 8px">插入参数</a-button>
      </InsertArgument>
    </a-modal>
    <FieldTree
      :isShowModal="state.isShowModal"
      :type="state.curFieldType"
      :allowDataType="state.allowDataType"
      :rootNodeType="state.rootNodeType"
      :params="state.curFieldTreeNode"
      @onSave="onSaveField"
      @onCloseModal="state.isShowModal = false"
    ></FieldTree>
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
  nextTick,
  toRaw,
  onUnmounted,
  onBeforeUnmount,
  watch
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { message, Modal, TableColumnsType, theme } from "ant-design-vue";
import {
  CloseOutlined,
  HolderOutlined,
  EllipsisOutlined,
  DeleteOutlined
} from "@ant-design/icons-vue";
import { SelectItemDto, WithNil } from "@/model/basic-model";
import {
  AccountDto,
  CatalogModuleInfoDto,
  FieldInfoDto,
  FieldTreeSelectDto,
  QueryConditionPropertiesDto,
  QueryInfoDto,
  QueryPropertiesOutputModelDto
} from "@/model/account-model";
import { AccountHelper } from "@/utils/account-helper";
import { ListContentEditorType } from "#/form";
import { RootTreeNodeType } from "@/model/const/tree";
import {
  EditorAtConditionOptions,
  SortKindMapDatas,
  SummaryMapDatas
} from "@/model/const/form";
import Sortable from "sortablejs";
import { useAppStore } from "@/store/modules/app";
import { klona } from "klona";
import {
  AutoTranslateDatas,
  defaultI18nDatas,
  systemI18nDataValues
} from "@/model/const/language";
import {
  VxeUI,
  VxeTable,
  VxeColumn,
  VxeColumnPropTypes,
  VxeTableEvents
} from "vxe-table";
import {
  VxeSelect,
  VxeNumberInput,
  VxeInput,
  VxeGlobalThemeName
} from "vxe-pc-ui";

defineOptions({ name: "VxeQueryEditor" });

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
  index: Number,
  curModule: {
    type: Object,
    default: {}
  },
  openModal: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(["onCloseEditor"]);

const timer = ref();

const state = reactive<{
  open: boolean;
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<CatalogModuleInfoDto>;
  queryInfo: QueryInfoDto;
  selectType: ListContentEditorType;
  conditionsData: string[];
  isShowModal: boolean;
  isShowJoinConditionsModal: boolean;
  curFieldType: string;
  allowDataType: WithNil<string[]>;
  fieldList: SelectItemDto[];
  autoParseItems: { value: string }[];
  rootNodeType: RootTreeNodeType[];
  selectedRowKeys: string[];
  selectedRowData: Record<string, any>;
  outputsList: any[];
  tempOutputsList: any[];
  curRowData: WithNil<QueryPropertiesOutputModelDto>;
  insertValue: WithNil<string>;
  sortableData: WithNil<Sortable>;
  curFieldTreeNode: WithNil<FieldTreeSelectDto>;
  errorFieldMap: Map<string, any[]>;
  closeByButton: boolean;
  overlayStyle: any;
  bodyStyle: any;
  isFullscreen: boolean;
  tableLoading: boolean;
  translateDatas: Record<string, any>;
  tableHeight: number;
  titleLanguages: any[];
}>({
  open: false,
  projectInfo: null,
  curModule: null,
  queryInfo: QueryInfoDto.create(),
  selectType: "None",
  conditionsData: EditorAtConditionOptions,
  isShowModal: false,
  isShowJoinConditionsModal: false,
  curFieldType: "",
  allowDataType: [],
  fieldList: [],
  autoParseItems: [],
  rootNodeType: ["dictionaries", "space", "system"],
  selectedRowKeys: [],
  selectedRowData: {},
  outputsList: [],
  tempOutputsList: [],
  curRowData: null,
  insertValue: null,
  sortableData: null,
  curFieldTreeNode: null,
  errorFieldMap: new Map(),
  closeByButton: false,
  overlayStyle: {},
  bodyStyle: {},
  isFullscreen: false,
  tableLoading: false,
  translateDatas: defaultI18nDatas,
  tableHeight: 300,
  titleLanguages: []
});
// 常量数据集
const constantState = reactive<any>({
  sort_kind: [
    {
      value: "fsASC",
      label: "ASC"
    },
    {
      value: "fsDESC",
      label: "DESC"
    }
  ],
  summary: [
    {
      value: "skSum",
      label: "Sum"
    },
    {
      value: "skMin",
      label: "Min"
    },
    {
      value: "skMax",
      label: "Max"
    },
    {
      value: "skCount",
      label: "Count"
    },
    {
      value: "skAverage",
      label: "Average"
    }
  ],
  data_type: [
    {
      value: "dtString",
      label: state.translateDatas["dtString"]
    },
    {
      value: "dtInteger",
      label: state.translateDatas["dtInteger"]
    },
    {
      value: "dtFloat",
      label: state.translateDatas["dtFloat"]
    },
    {
      value: "dtBoolean",
      label: state.translateDatas["dtBoolean"]
    },
    {
      value: "dtDateTime",
      label: state.translateDatas["dtDateTime"]
    },
    {
      value: "dtMemo",
      label: state.translateDatas["dtMemo"]
    },
    {
      value: "dtImage",
      label: state.translateDatas["dtImage"]
    },
    {
      value: "dtUrl",
      label: state.translateDatas["dtUrl"]
    },
    {
      value: "dtBinary",
      label: state.translateDatas["dtBinary"]
    },
    {
      value: "dtTimeStamp",
      label: state.translateDatas["dtTimeStamp"]
    }
  ]
});
const types = [
  {
    label: "无",
    value: "None"
  },
  {
    label: "表达式",
    value: "Expression"
  },
  {
    label: "SQL脚本",
    value: "SQLScript"
  }
];
const tableRef = ref();
const projectInfo = computed(() => store.accountList[store.accountIndex]);

const filterModuleOption = (input: string, option: any) => {
  // console.log("过滤数据", input, option);
  if (Array.isArray(option?.options)) return false;
  return option.value.indexOf(input) >= 0;
};

onMounted(() => {
  VxeUI.setTheme(app.darkMode as VxeGlobalThemeName);
});
watch(
  () => props.openModal,
  (currentValue, prevValue) => {
    console.log("watch监听props.openModal变化", currentValue, prevValue);
    if (currentValue !== null) {
      state.open = currentValue;
    } else {
      state.open = false;
    }
    if (state.open) {
      state.tableLoading = true;
      initEditor();
      translateInfo();
    }
  },
  {
    immediate: true
  }
);
const specifyModules = computed(() => {
  return state.outputsList.map(e => e.field_name) || [];
});
const filterOption = (value: string, option: any) => {
  if (!state.autoParseItems.length) return false;
  return option.value.toUpperCase().indexOf(value.toUpperCase()) !== -1;
};
function onSelectAutoComplete(e: any) {
  console.log("onSelectAutoComplete", e);
  window.event?.stopImmediatePropagation?.();
}
function onDropdownVisibleChange(open: boolean) {
  if (open) {
    setTimeout(() => {
      const ele = document.getElementsByClassName("ant-select-item");
      Array.prototype.forEach.call(ele, e => {
        e.style.lineHeight = 1.1;
        e.style.minHeight = "22px";
        e.style.padding = "2px 12px";
      });
    }, 50);
  }
}
const onSelectChange = (e: {
  checked: boolean;
  row: any;
  rowIndex: number;
}) => {
  console.log("勾选数据", e);
  if (e.checked) {
    if (!state.selectedRowKeys.find(item => item === e.row.rid)) {
      state.selectedRowKeys.push(e.row.rid);
    }
  } else {
    state.selectedRowKeys = state.selectedRowKeys.filter(
      item => item !== e.row.rid
    );
  }
};
const onSelectAllChange = (e: { records: any }) => {
  console.log("勾选所有数据", e);
  if (e.records.length) {
    state.selectedRowKeys = e.records.map(item => item.rid);
  } else {
    state.selectedRowKeys = [];
  }
};
const currentRowChangeEvent = (e: { row: any }) => {
  console.log(`行选中事件`, e);
  state.selectedRowData = e.row;
};
const calcErrorField = (str: string, data: any) => {
  if (state.errorFieldMap.size) {
    const arr = state.errorFieldMap.get(str);
    if (arr?.length) {
      return arr.find(e => e[str] === data) ? true : false;
    } else {
      return false;
    }
  } else {
    return false;
  }
};
const rowDragendEvent: VxeTableEvents.RowDragend = ({
  newRow,
  oldRow,
  _index
}) => {
  console.log(
    "拖拽完成，被拖拽行：",
    oldRow,
    "目标行：",
    newRow,
    "新旧位置：",
    _index
  );
  state.outputsList.splice(_index.oldIndex, 1);
  state.outputsList.splice(_index.newIndex, 0, oldRow);
  updateIndex();
  console.log("拖拽后表格", state.outputsList);
};
function initEditor() {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
  state.queryInfo = klona(toRefs(props).info.value) as QueryInfoDto;
  state.curModule = klona(props.curModule) as any;
  state.selectType = state.queryInfo.properties_class_name || "None";
  if (!state.queryInfo.properties) {
    state.queryInfo.properties = QueryConditionPropertiesDto.create();
  }
  if (state.selectType === "SQLScript") {
    state.autoParseItems =
      AccountHelper.extractSqlData(state.queryInfo.properties?.sql)?.map(e => {
        return { value: e };
      }) || [];
  }
  state.outputsList = state.queryInfo.properties?.output || [];
  updateIndex();
  if (state.selectType === "SQLScript" && store.curLanguages.length) {
    state.titleLanguages = store.curLanguages
      .filter(e => e !== "$00000804")
      .map((e: any) => {
        const dto = {
          title: `标题(${systemI18nDataValues[e]})`,
          dataIndex: e,
          width: 140
        };
        return dto;
      });

    state.outputsList.forEach(e => {
      if (!e.languages) {
        e.languages = {};
        store.curLanguages.forEach((c: string) => {
          if (c === "$00000804") {
            e.languages[c] = e.name;
          } else {
            e.languages[c] = "";
          }
        });
      } else {
        if (!e.name || e.name === "") {
          e.name = e.languages?.["$00000804"];
        }
      }
    });
    console.log("当前列表", state.outputsList, state.titleLanguages);
  } else {
    state.titleLanguages = [];
  }
  state.tableLoading = false;
  state.fieldList =
    projectInfo.value?.catalogs.map(e => {
      const dto = new SelectItemDto(e.name, e.rid, true, e);
      if (e.modules.length) {
        dto.children = e.modules.map(
          mo => new SelectItemDto(mo.name, mo.rid, true, mo)
        );
      } else {
        dto.children = [];
      }
      return dto;
    }) || [];
  checkDataError(false);
  console.log("填充编辑器监听值触发", state.queryInfo);
}

function openFullScreenModal(e: any) {
  state.isFullscreen = !state.isFullscreen;
  state.overlayStyle = AccountHelper.fullScreen(
    e,
    state.isFullscreen,
    state.bodyStyle
  );
  if (!state.isFullscreen) {
    Object.assign(state.bodyStyle, {
      minHeight: "32vh",
      height: "initial"
    });
    state.tableHeight = 300;
  } else {
    setTimeout(() => {
      const id1 = document.getElementById("selectTypeForm");
      const id2 = document.getElementById("flex-div");
      const id3 = document.getElementById("insert-modal");
      if (id1 && id2 && id3) {
        const otherHeight =
          id1.clientHeight + id2.clientHeight + id3.clientHeight + 53 + 93;
        state.tableHeight = window.innerHeight - otherHeight;
        console.log(
          "其余内容的高度",
          id1,
          id2,
          id3,
          otherHeight,
          state.tableHeight
        );
      }
    }, 100);
  }
}
function addRow() {
  const dto = QueryPropertiesOutputModelDto.create();
  if (state.selectType === "SQLScript") {
    dto.languages = {};
    store.curLanguages.forEach((c: string) => {
      if (c === "$00000804") {
        dto.languages[c] = dto.name;
      } else {
        dto.languages[c] = "";
      }
    });
  }
  state.outputsList.push(dto);
  updateIndex();
}
function removeRow() {
  if (state.selectedRowData) {
    // 可能有bug：拖拽后删除数据变化但视图未变
    const index = state.outputsList.findIndex(
      e => e.rid === state.selectedRowData.rid
    );
    state.outputsList.splice(index, 1);
    updateIndex();
    if (index <= state.outputsList.length - 1) {
      state.selectedRowData = state.outputsList[index];
    } else {
      state.selectedRowData = state.outputsList[state.outputsList.length - 1];
    }
    const $table = tableRef.value;
    if ($table) {
      $table.setCurrentRow(state.selectedRowData);
    }
    console.log("删除行", index, state.selectedRowData, state.outputsList);
  }
}
function batchRemoveRow() {
  if (state.selectedRowKeys.length) {
    state.outputsList = state.outputsList.filter(
      e => !state.selectedRowKeys.find(rid => e.rid === rid)
    );
    state.selectedRowKeys = [];
    state.queryInfo.properties.output = state.outputsList;
    updateIndex();
  }
}
function onRadioChange(e: Event) {
  if (
    state.queryInfo.properties_class_name !== state.selectType &&
    state.outputsList.length
  ) {
    state.tempOutputsList = klona(state.outputsList);
    state.outputsList = [];
  }
  if (state.queryInfo.properties_class_name === state.selectType) {
    state.outputsList = state.tempOutputsList;
  }
}
function onBlurChange(row: QueryPropertiesOutputModelDto) {
  checkDataError(false);
}
function updateIndex() {
  state.outputsList.forEach((e, i) => {
    e.index = i;
  });
}
function translateInfo() {
  Object.entries(AutoTranslateDatas).forEach(([key, value]: [string, any]) => {
    state.translateDatas[key] = value?.[store.defaultLanguage || "$00000409"];
  });
}
function openSelectModal(
  type: string,
  index?: number,
  record?: QueryPropertiesOutputModelDto
) {
  state.curFieldType = type;
  switch (state.curFieldType) {
    case "field_name":
    case "join_conditions":
      state.curRowData = record;
      if (state.curRowData) state.curRowData.index = klona(index) || 0;
      if (type === "join_conditions") {
        state.isShowJoinConditionsModal = true;
      } else {
        state.allowDataType = [];
        state.isShowModal = true;
      }
      break;
    // case 'dynamic':
    //   state.isShowJoinConditionsModal = true;
    //   break;
    default:
      state.isShowModal = true;
      break;
  }
}
function onInsertValueChange(value: string, field: string) {
  //console.log('获取插入值', value);
  state.insertValue = value;
  if (field === "dynamic") {
    state.queryInfo.properties[
      state.selectType === "Expression" ? "conditions" : "sql"
    ] = value;
  }
}
function saveJoinConditions() {
  if (!state.curRowData) return;
  state.isShowJoinConditionsModal = false;
  state.outputsList[state.curRowData.index].join_conditions = state.insertValue;
}

const isSqlProcessing = ref(false);

function handleSqlChange(e: any, field: string) {
  if (isSqlProcessing.value) return;
  isSqlProcessing.value = true;
  if (field === "dynamic") {
    state.queryInfo.properties[
      state.selectType === "Expression" ? "conditions" : "sql"
    ] = e;
    if (state.selectType === "Expression") {
      debounceSave(e, 1000);
    } else if (state.selectType === "SQLScript") {
      state.autoParseItems =
        AccountHelper.extractSqlData(e)?.map(g => {
          return { value: g };
        }) || [];
    }
  } else {
    state.insertValue = e;
  }
  setTimeout(() => {
    isSqlProcessing.value = false;
  }, 1000);
}
function onSaveField(params: FieldTreeSelectDto) {
  console.log("接收选中项", params);
  state.curFieldTreeNode = params;
  if (!state.queryInfo.properties || !state.curRowData) return;
  switch (state.curFieldType) {
    case "dynamic":
      break;
    default:
      (state.outputsList[state.curRowData.index] as any)[state.curFieldType] =
        AccountHelper.createSplitFieldByPoint(params, true);
      break;
  }
  checkDataError(false);
}
const debounceSave = (value: any, delay: number) => {
  clearTimeout(timer.value);
  //设置定时器
  timer.value = setTimeout(() => {
    state.autoParseItems =
      AccountHelper.extractSqlData(value)?.map(e => {
        return { value: e };
      }) || [];
  }, delay);
};
function goBackOnly() {
  state.closeByButton = true;
  emits("onCloseEditor", props.info, true);
}
function goBackSave() {
  state.closeByButton = true;
  checkDataError();
}
function checkDataError(hint = true) {
  const specialFields = AccountHelper.findSpecialSplitByPointFields(
    projectInfo.value
  );
  state.errorFieldMap = new Map();
  if (state.selectType !== "None") {
    // if (state.queryInfo.properties.data_link.module === '') {
    //   message.error(`请先选择链接模块！`);
    //   return;
    // }
    if (
      state.selectType === "SQLScript" &&
      state.queryInfo.properties.data_link.field_name === ""
    ) {
      if (hint) message.error(`请先选择链接字段！`);
      return;
    }
    const findArr: number[] = [];
    state.outputsList.forEach((e, i) => {
      if (state.selectType === "Expression") {
        if (e.join_conditions) {
          if (!specialFields.includes(e.join_conditions)) {
            const arr = state.errorFieldMap.get("join_conditions") || [];
            arr.push(e);
            state.errorFieldMap.set("join_conditions", arr);
          }
        }
        if (e.field_name) {
          if (!specialFields.includes(e.field_name)) {
            const arr = state.errorFieldMap.get("field_name") || [];
            arr.push(e);
            state.errorFieldMap.set("field_name", arr);
          }
        }
      }
      if (e.field_name === "") {
        findArr.push(i + 1);
      }
    });
    const tempArr: string[] = AccountHelper.extractAtBracketContent(
      state.queryInfo.properties_class_name === "Expression"
        ? state.queryInfo.properties.conditions
        : state.queryInfo.properties.sql
    );
    const errorArr: string[] = [];
    console.log("取出@[]中的字符", tempArr);
    if (tempArr.length && hint) {
      tempArr.forEach(t => {
        const temp = t.split(".");
        if (
          !specialFields.includes(t) ||
          state.curModule?.module?.name !== temp[0]
        ) {
          if (!errorArr.find(e => e === t)) {
            errorArr.push(t);
          }
        }
      });
      if (errorArr.length) {
        const msg = errorArr.map(e => "【" + e + "】");
        message.error(
          `条件中有错误的数据字段${msg.toLocaleString()}，请检查后提交！`
        );
        return;
      }
    }
    if (findArr.length && hint) {
      message.error(`第${findArr.toLocaleString()}行字段名不能为空！`);
      return;
    }
    if (state.errorFieldMap.size && hint) {
      message.error(`红色标记的字段不存在，请检查后提交！`);
      return;
    }
  }
  if (hint) {
    state.queryInfo.properties_class_name = state.selectType;
    if (state.queryInfo.properties_class_name === "Expression") {
      if (
        AccountHelper.hasErrDataCheck(
          state.queryInfo.properties.conditions,
          specialFields
        )
      )
        return;
      delete state.queryInfo.properties.sql;
    } else if (state.queryInfo.properties_class_name === "SQLScript") {
      if (
        AccountHelper.hasErrDataCheck(
          state.queryInfo.properties.sql,
          specialFields,
          true
        )
      )
        return;
      state.queryInfo.properties.output.forEach(e => {
        e.languages["$00000804"] = e.name;
      });
      delete state.queryInfo.properties.conditions;
    }
    state.queryInfo.properties.output = toRaw(
      state.outputsList.map(e => {
        delete e?._X_ROW_KEY;
        return toRaw(e);
      })
    );
    emits("onCloseEditor", state.queryInfo);
  }
}
onBeforeUnmount(() => {
  // console.log('查询编辑器页面销毁前', state.queryInfo, props.info);
  // if (!state.closeByButton) {
  //   let changeData: any = [];
  //   AccountHelper.checkTwoObjDataSame(state.queryInfo, props.info, changeData);
  //   console.log('检查对象重复结果', changeData);
  //   if (!changeData.length) return;
  //   Modal.confirm({
  //     title: '您已修改数据！！',
  //     content: `是否保存【${state.queryInfo.name}】查询数据？`,
  //     onOk: () => {
  //       console.log('待保存数据', state.queryInfo);
  //       checkDataError();
  //       store.storeCardInfoData(
  //         'query',
  //         state.queryInfo,
  //         state.curModule as any,
  //         { index: props.index },
  //         () => {
  //           // emits('onUpdate');
  //         }
  //       );
  //     }
  //   });
  // }
});
onUnmounted(() => {
  clearTimeout(timer.value);
  state.sortableData?.destroy();
});
</script>
<style scoped lang="less">
.v-enter-active,
.v-leave-active {
  transition: 0.3s ease-in;
}

.v-enter-from,
.v-leave-to {
  transform: translateX(330px);
  opacity: 0;
}
:deep(.ant-btn) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
}
:deep(.ant-form-item) {
  margin-bottom: 16px;
}
:deep(.ant-checkbox-wrapper) {
  border: none;
}
:deep(.ant-select .ant-select-selector) {
  border: none;
}
:deep(.ant-table-thead) {
  tr {
    th {
      padding: 4px 2px !important;
    }
  }
}
:deep(.ant-table-tbody) {
  tr {
    td {
      padding: 2px !important;
    }
  }
}
:deep(.ant-input-affix-wrapper) {
  padding: 0px;
}
:deep(.vxe-number-input--minus-btn) {
  width: 2em !important;
}
:deep(.vxe-number-input--plus-btn) {
  width: 2em !important;
}
.table-margin {
  margin-bottom: 16px;
}
</style>
