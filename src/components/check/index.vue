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
        backgroundColor: app.darkMode === 'light' ? '#ffffff' : '#121212'
      }"
    >
      <template #left>
        <div class="pane-content">
          <vxe-table
            ref="tableRef"
            border
            auto-resize
            show-overflow
            show-header-overflow
            size="mini"
            height="90%"
            :loading="state.tableLoading"
            :data="tableData"
            :virtual-y-config="{ enabled: true, gt: 0 }"
            :row-config="{ keyField: 'majorCategory' }"
            :scrollbar-config="{ y: { visible: 'hidden' } }"
              :expand-config="{ expandRowKeys: ['space'], accordion: true }"
            >
              <vxe-column type="expand" width="40" align="center">
                <template #content="{ row }">
                  <div class="expand-wrapper">
                    <vxe-table
                      border
                      auto-resize
                      show-overflow
                      show-header-overflow
                      size="mini"
                      :data="row.children"
                      height="400"
                      :column-config="{ resizable: true }"
                      :row-config="{ isCurrent: true }"
                      :tooltip-config="{
                        enterable: true,
                        maxWidth: 460,
                        maxHeight: 260
                      }"
                      @current-row-change="
                        currentRowChangeEvent(
                          $event,
                          row.majorCategory,
                          'click'
                        )
                      "
                      @cell-dblclick="
                        currentRowChangeEvent(
                          $event,
                          row.majorCategory,
                          'dbClick'
                        )
                      "
                    >
                      <vxe-column
                        type="seq"
                        width="48"
                        align="center"
                      ></vxe-column>
                      <vxe-column
                        field="errValue"
                        title="错误值"
                        min-width="160"
                        align="center"
                      ></vxe-column>
                      <vxe-column
                        field="errPath"
                        title="所在路径"
                        min-width="150"
                        align="center"
                        :visible="
                          !['permission', 'language'].includes(
                            row.majorCategory
                          )
                        "
                      ></vxe-column>
                      <vxe-column
                        field="belongedCatalog"
                        title="所属文件夹"
                        align="center"
                        width="92"
                        :visible="
                          !['permission', 'language'].includes(
                            row.majorCategory
                          )
                        "
                      ></vxe-column>
                      <vxe-column
                        field="errMsg"
                        title="错误信息"
                        min-width="200"
                        align="center"
                      ></vxe-column>
                      <vxe-column
                        field="mappedType"
                        title="类别"
                        align="center"
                        width="110"
                      >
                        <template #default="{ row }">
                          {{ checkMappedTypeDatas[row.type] || row.type }}
                        </template>
                      </vxe-column>
                      <vxe-column
                        field="mappedErrLevel"
                        title="等级"
                        align="center"
                        width="68"
                      >
                        <template #default="{ row }">
                          <a-tag
                            color="error"
                            style="margin-inline-end: 0"
                            v-if="
                              checkErrorLevelMappedDatas[row.errLevel] ===
                              '错误'
                            "
                            >{{
                              checkErrorLevelMappedDatas[row.errLevel] ||
                              row.errLevel
                            }}</a-tag
                          >
                          <a-tag
                            color="warning"
                            style="margin-inline-end: 0"
                            v-else
                          >{{
                            checkErrorLevelMappedDatas[row.errLevel] ||
                            row.errLevel
                          }}</a-tag>
                        </template>
                      </vxe-column>
                    </vxe-table>
                    <vxe-pager
                      v-model:currentPage="pageVO.currentPage"
                      v-model:pageSize="pageVO.pageSize"
                      :total="getCategoryTotal(row.majorCategory)"
                      @page-change="pageChange($event, row)"
                    >
                    </vxe-pager>
                  </div>
                </template>
              </vxe-column>
              <vxe-column
                field="majorCategory"
                title="业务类型"
                min-width="120"
                align="center"
              >
                <template #default="{ row }">
                  {{ calcMajorCategory(row.majorCategory) }}
                </template>
              </vxe-column>
              <vxe-column
                field="errorCount"
                title="错误总数"
                min-width="120"
                align="center"
              >
                <template #default="{ row }">
                  <span style="color: red">{{ row.errorCount }}</span>
                </template>
              </vxe-column>
              <vxe-column
                field="warningCount"
                title="警告总数"
                min-width="120"
                align="center"
              >
                <template #default="{ row }">
                  <span style="color: rgb(215 161 63)">{{
                    row.warningCount
                  }}</span>
                </template>
              </vxe-column>
            </vxe-table>
          </div>
        </template>
        <template #right>
          <div style="height: 100%" v-if="state.bindCompData?.info">
            <component
              :is="currentComp"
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
  shallowRef,
  triggerRef,
  toRefs,
  onMounted,
  watch,
  computed,
  toRaw,
  markRaw,
  onUnmounted
} from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { message, Modal, TableColumnsType, theme } from "ant-design-vue";
import { SearchOutlined } from "@ant-design/icons-vue";
import {
  AccountCheckCountDto,
  AccountCheckInfoDto,
  AccountDto,
  CatalogModuleInfoDto
} from "@/model/account-model";
import {
  AccountCheckObjType,
  MajorCategoryType
} from "@/model/properties-model";
import { WithNil } from "@/model/basic-model";
import {
  BasicFormItemDto,
  MajorCategoryTypeMappedDatas,
  AccountCheckMappedTypeDatas,
  AccountCheckErrorLevelMappedDatas
} from "@/model/account-model";
import { AccountHelper } from "@/utils/account-helper";
import {
  DictionariesFieldInfoFormArray,
  FieldInfoFormArray
} from "@/model/const/form";
import { ModuleInfoDto } from "@/model/account-model";
import { klona } from "klona";
import { useAppStore } from "@/store/modules/app";
import { VxeUI, VxeTable, VxeColumn, VxeColumnPropTypes } from "vxe-table";
import { VxePager } from "vxe-pc-ui";
import { isNil } from "lodash-es";

defineOptions({ name: "check" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const projectInfoRef = shallowRef<WithNil<AccountDto>>(null);
const verifyDataRef = shallowRef<WithNil<Record<MajorCategoryType, AccountCheckInfoDto[]>>>(null);
const tableData = shallowRef<AccountCheckCountDto[]>([]);

const state = reactive<{
  curModule: WithNil<CatalogModuleInfoDto>;
  tableLoading: boolean;
  expandedRowKeys: string[];
  expandedData: WithNil<AccountCheckCountDto>;
  activatedType: WithNil<AccountCheckObjType>;
  selectedRowKeys: string[];
  selectedRowData: {
    majorCategory: WithNil<MajorCategoryType>;
    record: WithNil<AccountCheckInfoDto>;
    item: any;
    mode: "click" | "dbClick";
    index?: number;
    parentIndex?: number;
  };
  fieldFormArray: Record<string, BasicFormItemDto[][]>;
  fieldBelongModule: WithNil<ModuleInfoDto>;
  bindCompData: any;
}>({
  curModule: null,
  tableLoading: false,
  expandedRowKeys: [],
  expandedData: null,
  activatedType: null,
  selectedRowKeys: [],
  selectedRowData: {
    majorCategory: null,
    record: null,
    item: null,
    mode: "click"
  },
  fieldFormArray: FieldInfoFormArray,
  fieldBelongModule: null,
  bindCompData: {}
});
const currentComp = ref<any>(null);
const checkMappedTypeDatas: any = AccountCheckMappedTypeDatas;
const checkErrorLevelMappedDatas: any = AccountCheckErrorLevelMappedDatas;
const pageVO = reactive({
  currentPage: 1,
  pageSize: 50
});
const selectRow = (
  record: AccountCheckInfoDto,
  majorCategory: MajorCategoryType,
  mode: "click" | "dbClick"
) => {
  const rawErrData = record.errData ? toRaw(record.errData) : null;
  state.selectedRowData = {
    majorCategory: majorCategory,
    record: toRaw(record),
    item: rawErrData ? klona(rawErrData) : null,
    mode: mode
  };
  if (state.selectedRowData.item) {
    state.selectedRowData.item.index = !isNil(state.selectedRowData.item.index)
      ? Number(state.selectedRowData.item.index)
      : null;
    state.selectedRowData.item.parentIndex = !isNil(
      state.selectedRowData.item.parentIndex
    )
      ? Number(state.selectedRowData.item.parentIndex)
      : null;
  }
  const rawAcc = projectInfoRef.value ?? resolveRawAccount();
  if (record.type === "group") {
    state.selectedRowData.parentIndex = record.index;
  } else if (
    ["field", "field-items", "field-link", "field-formula"].includes(
      record.type
    )
  ) {
    state.selectedRowData.parentIndex = record.parentIndex;
    state.selectedRowData.index = record.index;
    const foundMod = rawAcc
      ? AccountHelper.findNodeDataByPoint(record.errPath, rawAcc)?.customData
      : null;
    state.fieldBelongModule = foundMod ? toRaw(foundMod) : null;
  } else {
    state.selectedRowData.index = record.index;
    state.selectedRowData.parentIndex = record.parentIndex;
  }
  state.activatedType = record.type;
  getCurrentComponent();
  if (
    !["dictionaries", "dictionaries-field", "catalog"].includes(record.type)
  ) {
    const errPathData = rawAcc
      ? AccountHelper.findNodeDataByPoint(record.errPath, rawAcc, false)
      : null;
    const curModule = CatalogModuleInfoDto.create();
    curModule.type = "update";
    curModule.module = errPathData?.customData ? toRaw(errPathData.customData) : null;
    curModule.catalogIndex = errPathData?.parentIndex || 0;
    curModule.moduleIndex = errPathData?.index || 0;
    store.storeVerifyModule(curModule);
  }
};
const calcMajorCategory = (key: MajorCategoryType) => {
  return MajorCategoryTypeMappedDatas[key];
};
const getCategoryTotal = (key: MajorCategoryType) => {
  return verifyDataRef.value?.[key]?.length ?? 0;
};
// 前端分页
const handlePageData = (row: any) => {
  const { pageSize, currentPage } = pageVO;
  row.children = verifyDataRef.value?.[
    row.majorCategory as MajorCategoryType
  ].slice((currentPage - 1) * pageSize, currentPage * pageSize);
  triggerRef(tableData);
};
const pageChange = (
  params: { pageSize: number; currentPage: number },
  row: any
) => {
  pageVO.currentPage = params.currentPage;
  pageVO.pageSize = params.pageSize;
  handlePageData(row);
};
const currentRowChangeEvent = (
  e: { row: any },
  majorCategory: MajorCategoryType,
  mode: "click" | "dbClick"
) => {
  console.log(`行选中事件`, majorCategory, e);
  selectRow(e.row, majorCategory, mode);
};
const getCurrentComponent = async (isSameType: boolean = false) => {
  let targetComp = null;
  if (!state.selectedRowData?.record) {
    currentComp.value = null;
    return;
  }
  console.log(
    "当前显示卡片组件切换前",
    state.selectedRowData,
    state.bindCompData,
    state.activatedType
  );
  switch (state.activatedType) {
    case "dictionaries":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/DictionariesInfo.vue")).default
        );
      }
      state.bindCompData = { info: state.selectedRowData };
      break;
    case "catalog":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/CatalogInfo.vue")).default
        );
      }
      state.bindCompData = {
        info: state.selectedRowData
      };
      break;
    case "module":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/ModuleInfo.vue")).default
        );
      }
      state.bindCompData = { info: state.selectedRowData, mode: "edit" };
      break;
    case "group":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/GroupInfo.vue")).default
        );
      }
      state.bindCompData = { info: state.selectedRowData };
      break;
    case "field":
    case "dictionaries-field":
    case "field-items":
    case "field-link":
    case "field-formula":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/FieldInfo.vue")).default
        );
      }
      state.fieldFormArray =
        state.selectedRowData?.majorCategory === "space"
          ? FieldInfoFormArray
          : DictionariesFieldInfoFormArray;
      state.bindCompData = {
        info: state.selectedRowData,
        type:
          state.activatedType === "dictionaries-field"
            ? "dictionaries"
            : "module",
        moduleInfo: state.fieldBelongModule,
        formArray: state.fieldFormArray
      };
      break;
    case "fill":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/FillInfo.vue")).default
        );
      }
      state.bindCompData = { info: state.selectedRowData };
      break;
    case "link":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/LinkInfo.vue")).default
        );
      }
      state.bindCompData = { info: state.selectedRowData };
      break;
    case "query":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/QueryInfo.vue")).default
        );
      }
      state.bindCompData = { info: state.selectedRowData };
      break;
    case "permission":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/PermissionInfo.vue")).default
        );
      }
      state.bindCompData = { info: state.selectedRowData };
      break;
    case "language":
      if (!isSameType) {
        targetComp = markRaw(
          (await import("@/components/info/LanguageInfo.vue")).default
        );
      }
      state.bindCompData = { info: state.selectedRowData };
      break;
    default:
      targetComp = null;
      state.bindCompData = {};
      break;
  }
  if (targetComp) {
    currentComp.value = targetComp;
  }
  console.log("当前显示卡片组件切换后", state.bindCompData, currentComp.value);
};
function resolveRawAccount(): WithNil<AccountDto> {
  const cur = store.accountList[store.accountIndex];
  return cur ? toRaw(cur) : null;
}

let mountedVerifyRaf = 0;
let mountedVerifyDone = false;

onMounted(() => {
  projectInfoRef.value = resolveRawAccount();
  state.tableLoading = true;
  mountedVerifyRaf = requestAnimationFrame(() => {
    mountedVerifyRaf = 0;
    mountedVerifyDone = true;
    initMajorData();
  });
});

watch(
  () => [store.accountIndex, store.accountList[store.accountIndex]],
  ([, nextAcc], [, prevAcc]) => {
    projectInfoRef.value = resolveRawAccount();
    if (mountedVerifyDone && nextAcc && nextAcc !== prevAcc) {
      initMajorData();
    }
  }
);

function initMajorData() {
  const rawAcc = resolveRawAccount();
  projectInfoRef.value = rawAcc;
  if (!rawAcc) {
    state.tableLoading = false;
    return;
  }
  try {
    const nextVerify = AccountHelper.checkAccountVerify(rawAcc);
    verifyDataRef.value = nextVerify;
    const nextTable: AccountCheckCountDto[] = [];
    for (const [key, value] of Object.entries(nextVerify)) {
      let errCount = 0;
      let warningCount = 0;
      value.forEach(e => {
        if (e.errLevel === "error") {
          errCount++;
        } else if (e.errLevel === "warning") {
          warningCount++;
        }
      });
      nextTable.push(
        new AccountCheckCountDto(
          key as MajorCategoryType,
          errCount,
          warningCount,
          nextVerify[key as MajorCategoryType].slice(
            (pageVO.currentPage - 1) * pageVO.pageSize,
            pageVO.currentPage * pageVO.pageSize
          )
        )
      );
    }
    tableData.value = nextTable;
  } finally {
    state.tableLoading = false;
  }
}
function onExpandChange(expanded: boolean, record: AccountCheckCountDto) {
  console.log(expanded, record);
  state.expandedData = record;
  if (record.majorCategory === "space") {
    state.fieldFormArray = FieldInfoFormArray;
  } else {
    state.fieldFormArray = DictionariesFieldInfoFormArray;
  }
  getCurrentComponent();
}
function onUpdate() {
  setTimeout(() => {
    const rawAcc = resolveRawAccount();
    projectInfoRef.value = rawAcc;
    if (!rawAcc) return;
    const nextVerify = AccountHelper.checkAccountVerify(rawAcc);
    verifyDataRef.value = nextVerify;
    tableData.value.forEach(e => {
      if (
        !nextVerify[e.majorCategory].find(
          ve => ve.rid === state.selectedRowData.record?.rid
        )
      ) {
        let errCount = 0;
        let warningCount = 0;
        nextVerify[e.majorCategory].forEach(item => {
          if (item.errLevel === "error") {
            errCount++;
          } else if (item.errLevel === "warning") {
            warningCount++;
          }
        });
        e.errorCount = errCount;
        e.warningCount = warningCount;
        e.children = nextVerify[e.majorCategory as MajorCategoryType].slice(
          (pageVO.currentPage - 1) * pageVO.pageSize,
          pageVO.currentPage * pageVO.pageSize
        );
      }
    });
    triggerRef(tableData);
    state.selectedRowData = {
      majorCategory: null,
      record: null,
      item: null,
      mode: "click"
    };
    state.activatedType = null;
    message.success("已修正数据，校验通过！");
  }, 500);
}
onUnmounted(() => {
  if (mountedVerifyRaf) {
    cancelAnimationFrame(mountedVerifyRaf);
    mountedVerifyRaf = 0;
  }
  projectInfoRef.value = null;
  verifyDataRef.value = null;
  tableData.value = [];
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
.expand-wrapper {
  padding: 16px;
}
:deep(.vxe-table--body-wrapper)::-webkit-scrollbar {
  width: 0;
  height: 0;
  display: none;
}
:global(.vxe-table--tooltip-wrapper .vxe-tooltip--content) {
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: anywhere;
}
</style>
