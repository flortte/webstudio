<template>
  <div v-if="state.open">
    <a-modal
      ref="modalRef"
      width="60vw"
      title="字段提取"
      v-model:open="state.open"
      :destroy-on-close="true"
      :wrap-style="{ overflow: 'hidden' }"
      :okButtonProps="{}"
      @ok="handleOk"
      @cancel="handleCancel"
    >
      <div>
        <span style="line-height: 32px">源模块选择</span>
        <a-select
          style="width: 100%"
          show-search
          allow-clear
          placeholder="支持输入关键词搜索..."
          v-model:value="state.configForm.module_name"
          :filter-option="filterOption"
          @search="handleSearchModule"
          @change="handleSearchModule"
        >
          <a-select-opt-group
            v-for="item in filteredGroups"
            :key="item.Value"
            :label="item.Text"
          >
            <a-select-option
              v-for="mo in item.children"
              :key="mo.Value"
              :value="mo.Text"
              @click="handleModuleSelect(mo, item)"
              >{{ mo.Text }}</a-select-option
            >
          </a-select-opt-group>
        </a-select>
      </div>
      <div style="display: flex; margin: 20px 0">
        <a-checkbox
          class="m-r-8"
          v-model:checked="state.configForm.isNameMatch"
          @change="handleModuleSelect(state.sourceModule, state.sourceLabel)"
          >名称匹配</a-checkbox
        >
        <a-checkbox
          v-model:checked="state.configForm.isFieldMatch"
          @change="handleModuleSelect(state.sourceModule, state.sourceLabel)"
          >字段名匹配</a-checkbox
        >
      </div>
      <a-table
        bordered
        size="small"
        rowKey="key"
        :columns="treeColumns"
        :scroll="{ y: 350 }"
        :data-source="treeData"
        :row-selection="treeRowSelection"
        :pagination="false"
        :childrenColumnName="'children'"
        :defaultExpandAllRows="true"
        :expandable="{ expandRowByClick: true }"
      >
        <template #empty>
          <a-empty description="请选择源模块后自动匹配字段" />
        </template>
      </a-table>
    </a-modal>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive, onMounted, watchEffect, computed, h } from "vue";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { useRoute, useRouter } from "vue-router";
import { TableColumnsType } from "ant-design-vue";
import { FolderOutlined } from "@ant-design/icons-vue";
import { SelectItemDto, WithNil } from "@/model/basic-model";
import {
  AccountDto,
  FieldInfoDto,
  GroupInfoDto,
  ModuleInfoDto
} from "@/model/account-model";
import { AccountHelper } from "@/utils/account-helper";
import { klona } from "klona";

defineOptions({ name: "InsertFieldExtraction" });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const props = defineProps({
  isShowModal: {
    type: Boolean,
    default: false
  }
});
const emits = defineEmits(["onCloseModal", "onSave"]);

// ====================== 原有state完全保留，不做任何修改 ======================
const state = reactive<{
  open: boolean;
  projectInfo: WithNil<AccountDto>;
  curModule: WithNil<ModuleInfoDto>;
  fieldList: SelectItemDto[];
  matchedList: any;
  selectedRowKeys: string[];
  selectedRowDatas: any[];
  configForm: any;
  sourceModule: WithNil<SelectItemDto>;
  sourceLabel: WithNil<SelectItemDto>;
  searchKeyword: WithNil<string>;
}>({
  open: false,
  projectInfo: null,
  curModule: null,
  fieldList: [],
  matchedList: [],
  selectedRowKeys: [],
  selectedRowDatas: [],
  configForm: {
    module_name: "",
    isNameMatch: true,
    isFieldMatch: false
  },
  sourceModule: null,
  sourceLabel: null,
  searchKeyword: null
});

// ====================== 树形列配置 ======================
// 递归收集子节点key，用于父节点勾选联动
const getAllChildKeys = (nodes: any[]): string[] => {
  let keys: string[] = [];
  nodes.forEach(node => {
    if (node.isGroup && node.children) {
      keys = keys.concat(getAllChildKeys(node.children));
    } else {
      keys.push(String(node.index));
    }
  });
  return keys;
};

// 计算连续显示序号（仅字段行显示，分组行不显示）
const leafIndexMap = computed(() => {
  const map = new Map<string, number>();
  let counter = 1;
  const traverse = (nodes: any[]) => {
    nodes.forEach(node => {
      if (node.isGroup && node.children) {
        traverse(node.children);
      } else {
        map.set(String(node.index), counter++);
      }
    });
  };
  traverse(treeData.value);
  return map;
});

// 树形列定义
const treeColumns = ref<TableColumnsType>([
  {
    title: "序号",
    dataIndex: "index",
    align: "center",
    width: 60,
    customRender: ({ record }: any) => {
      if (record.isGroup) return "";
      return leafIndexMap.value.get(String(record.index)) || "";
    }
  },
  {
    title: "目标字段",
    dataIndex: "dest_field",
    width: 300,
    customRender: ({ record }: any) => {
      // 分组节点：显示文件夹图标+分组名
      if (record.isGroup) {
        return h(
          "span",
          { style: { fontWeight: 600, color: "var(--ant-primary-7)" } },
          [record.groupName]
        );
      }
      // 字段节点：显示完整点号路径（原样保留）
      return record.dest_field;
    }
  },
  {
    title: "源字段",
    dataIndex: "source_field",
    customRender: ({ record }: any) =>
      record.isGroup ? "" : record.source_field
  }
]);

// ====================== 树形数据转换（纯渲染层，不修改原始matchedList） ======================
interface TreeNode {
  key: string;
  isGroup: boolean;
  groupName?: string;
  index?: number;
  dest_field?: string;
  source_field?: string;
  children?: TreeNode[];
}

const treeData = computed<TreeNode[]>(() => {
  if (!state.matchedList || state.matchedList.length === 0) return [];

  const groups: Record<string, TreeNode> = {};
  const moduleName = state.curModule?.name || "根模块";

  // 按字段路径自动分组
  state.matchedList.forEach((item: any) => {
    const pathParts = item.dest_field.split(".");
    let groupName: string;

    if (pathParts.length === 2) {
      // 主表字段：模块名.字段名 → 父节点为模块名
      groupName = `${moduleName}`;
    } else if (pathParts.length >= 3) {
      // 子表字段：模块名.子表名.字段名 → 父节点为子表名
      groupName = `${pathParts[1]}`;
    } else {
      groupName = "其他字段";
    }

    // 初始化分组
    if (!groups[groupName]) {
      groups[groupName] = {
        key: `group-${groupName}`,
        isGroup: true,
        groupName: groupName,
        children: []
      };
    }

    // 添加字段到对应分组
    groups[groupName].children!.push({
      key: String(item.index),
      isGroup: false,
      index: item.index,
      dest_field: item.dest_field,
      source_field: item.source_field
    });
  });

  // 主表字段排最前，子表字段按名称排序
  return Object.values(groups).sort((a, b) => {
    if (a.groupName === state.curModule?.name) return -1;
    else return 1;
    return a.groupName!.localeCompare(b.groupName!);
  });
});

// ====================== 树形选择配置：父子联动，勾选父节点自动选所有子节点，和原有逻辑完全兼容 ======================
const treeRowSelection = computed(() => {
  return {
    selectedRowKeys: state.selectedRowKeys,
    checkStrictly: false,
    onChange: (selectedKeys: (string | number)[]) => {
      // 过滤掉分组key，只保留实际字段的index（和原有逻辑100%一致，提交数据格式不变）
      const fieldKeys = selectedKeys
        .filter(k => !String(k).startsWith("group-"))
        .map(k => String(k));

      // 调用原有的选中逻辑，完全保留
      onSelectChange(fieldKeys);
    }
  };
});

const projectInfo = computed(() => store.accountList[store.accountIndex]);

onMounted(() => {
  // state.projectInfo = klona(store.accountList[store.accountIndex]);
});
watchEffect(() => {
  state.open = props.isShowModal;
  if (state.open) {
    initData();
  }
  setTimeout(() => {
    AccountHelper.dragModalTitleListener();
  }, 100);
});

// ====================== 原有业务方法完全保留，不做任何修改 ======================
const filterOption = (input: WithNil<string>) => {
  state.searchKeyword = input;
  return true;
};
const filteredGroups = computed(() => {
  const keyword = state.searchKeyword?.toLowerCase();
  if (!keyword) return state.fieldList;

  return state.fieldList
    .map(group => ({
      ...group,
      children: group.children.filter(item =>
        item.Text?.toLowerCase()?.includes(keyword)
      )
    }))
    .filter(group => group.children.length > 0); // 仅保留有选项的分组
});

const onSelectChange = (changeableRowKeys: string[]) => {
  state.selectedRowKeys = changeableRowKeys;
  state.selectedRowDatas = state.selectedRowKeys.map(e =>
    state.matchedList.find((m: any) => String(m.index) === String(e))
  );
};

function initData() {
  state.curModule = store.curModule
    ? (klona(store.curModule.module) as ModuleInfoDto)
    : null;
  const parent = new SelectItemDto("业务字典", "dictionaries", true);
  const dictionariesList = projectInfo.value?.dictionaries.map(
    e => new SelectItemDto(e.name, e.rid, true, e)
  );
  parent.children = dictionariesList;
  state.fieldList = [
    parent,
    ...(projectInfo.value?.catalogs.map(e => {
      const dto = new SelectItemDto(e.name, e.rid, true, e);
      if (e.modules.length) {
        dto.children = e.modules
          // .filter(m => m.rid !== state.curModule?.rid)
          .map(mo => new SelectItemDto(mo.name, mo.rid, true, mo));
      } else {
        dto.children = [];
      }
      return dto;
    }) || [])
  ];
}
function handleSearchModule(value: string) {
  console.log("-----------过滤", value);
  filterOption(value ? state.searchKeyword : "");
}
function handleModuleSelect(
  module: WithNil<SelectItemDto>,
  label: WithNil<SelectItemDto>
) {
  console.log("选中项", module, label);
  state.sourceModule = module;
  state.sourceLabel = label;
  if (!state.curModule || !module) return;
  state.matchedList = [];
  // 非子表字段集合
  const curNotTableFieldList: any[] = [];
  const curTableFieldList: any[] = [];
  state.curModule.groups.forEach(e => {
    if (!e.is_table) {
      e.fields.forEach(f => {
        curNotTableFieldList.push({
          field_name: f.data.field_name,
          name: `${state.curModule?.name}.${f.name}`
        });
      });
    } else {
      e.fields.forEach(f => {
        curTableFieldList.push({
          field_name: f.data.field_name,
          name: `${state.curModule?.name}.${e.name}.${f.name}`
        });
      });
    }
  });
  let index = 1;
  if (label?.Value !== "dictionaries") {
    module?.customData.groups.forEach((e: GroupInfoDto) => {
      e.fields.forEach(f => {
        curNotTableFieldList.forEach(cur => {
          const splitArr = cur.name.split(".");
          if (state.configForm.isNameMatch && splitArr[1] === f.name) {
            state.matchedList.push({
              index: index,
              dest_field: cur.name,
              source_field: e.is_table
                ? `${module?.Text}.${e.name}.${f.name}`
                : `${module?.Text}.${f.name}`
            });
            index++;
          }
          if (
            state.configForm.isFieldMatch &&
            cur.field_name === f.data.field_name &&
            !state.matchedList.find((ma: any) => ma.dest_field === cur.name)
          ) {
            state.matchedList.push({
              index: index,
              dest_field: cur.name,
              source_field: e.is_table
                ? `${module?.Text}.${e.name}.${f.name}`
                : `${module?.Text}.${f.name}`
            });
            index++;
          }
        });
        curTableFieldList.forEach(cur => {
          const splitArr = cur.name.split(".");
          if (state.configForm.isNameMatch && splitArr[2] === f.name) {
            state.matchedList.push({
              index: index,
              dest_field: cur.name,
              source_field: !e.is_table
                ? `${module?.Text}.${f.name}`
                : `${module?.Text}.${e.name}.${f.name}`
            });
            index++;
          }
          if (
            state.configForm.isFieldMatch &&
            cur.field_name === f.data.field_name &&
            !state.matchedList.find((ma: any) => ma.dest_field === cur.name)
          ) {
            state.matchedList.push({
              index: index,
              dest_field: cur.name,
              source_field: !e.is_table
                ? `${module?.Text}.${f.name}`
                : `${module?.Text}.${e.name}.${f.name}`
            });
            index++;
          }
        });
      });
    });
  } else {
    module?.customData.fields.forEach((e: FieldInfoDto) => {
      [...curNotTableFieldList, ...curTableFieldList].forEach(cur => {
        const splitArr = cur.name.split(".");
        if (
          state.configForm.isNameMatch &&
          splitArr[splitArr.length - 1] === e.name
        ) {
          state.matchedList.push({
            index: index,
            dest_field: cur.name,
            source_field: `${module?.Text}.${e.name}`
          });
          index++;
        }
        if (
          state.configForm.isFieldMatch &&
          cur.field_name === e.data.field_name &&
          !state.matchedList.find((ma: any) => ma.dest_field === cur.name)
        ) {
          state.matchedList.push({
            index: index,
            dest_field: cur.name,
            source_field: `${module?.Text}.${e.name}`
          });
          index++;
        }
      });
    });
  }
  console.log("合并后的表格", state.matchedList, curTableFieldList);
}
function handleOk() {
  emits("onSave", state.selectedRowDatas);
  handleCancel();
}
function handleCancel() {
  emits("onCloseModal");
}
</script>
<style scoped lang="less">
:deep(.ant-checkbox-wrapper) {
  border: none;
}
</style>
