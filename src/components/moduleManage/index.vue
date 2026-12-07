<template>
  <a-space align="end" style="margin-bottom: 16px">
    <a-button
      class="m-r-5"
      type="primary"
      :disabled="!state.selectedRowKeys.length"
      @click="batchData('copy')"
    >
      批量复制
    </a-button>
    <a-button
      class="m-r-5"
      type="primary"
      :disabled="!state.selectedRowKeys.length"
      @click="batchData('cut')"
    >
      批量剪切
    </a-button>
    <a-button
      type="primary"
      danger
      :disabled="!state.selectedRowKeys.length"
      @click="batchData('remove')"
    >
      批量删除
    </a-button>
  </a-space>
  <div>
    <a-table
      size="small"
      :bordered="true"
      :columns="columns"
      rowKey="name"
      :scroll="{ y: '70vh' }"
      :data-source="state.catalogs"
      :childrenColumnName="'modules'"
      :row-selection="rowSelection"
      :defaultExpandAllRows="true"
      :customRow="customRow"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'action'">
          <a-space>
            <a
              v-if="calcCopyData(record, 'copy')"
              @click="batchData('withdraw', record)"
              >取消复制</a
            >
            <a
              v-if="calcCopyData(record, 'cut')"
              @click="batchData('withdraw', record)"
              >取消剪切</a
            >
            <a @click="batchData('paste', record)">粘贴</a>
          </a-space>
        </template>
      </template>
    </a-table>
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
  createVNode
} from 'vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { message, Modal, theme } from 'ant-design-vue';
import { SearchOutlined } from '@ant-design/icons-vue';
import {
  BaseInfoDto,
  CVItemPropsNewDto,
  CatalogInfoDto
} from '@/model/account-model';
import { klona } from 'klona';
import { useAppStore } from '@/store/modules/app';
import { WithNil } from '@/model/basic-model';
import { AccountHelper } from '@/utils/account-helper';
import { isNil } from 'lodash-es';
import { toRaw } from 'vue';

defineOptions({ name: 'moduleManage' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const state = reactive<{
  catalogs: CatalogInfoDto[];
  selectedRowKeys: string[];
  selectedRowData: Record<string, any>;
  selectedRowDatas: BaseInfoDto[];
  selectType: WithNil<'catalog' | 'module'>;
}>({
  catalogs: [],
  selectedRowKeys: [],
  selectedRowData: {},
  selectedRowDatas: [],
  selectType: null
});

const columns = [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name'
  },
  {
    title: 'TableName',
    dataIndex: 'table_name',
    key: 'table_name'
  },
  {
    title: 'TitleField',
    dataIndex: 'title_field',
    key: 'title-field'
  },
  {
    title: '操作',
    dataIndex: 'action',
    key: 'action'
  }
];
const rowSelection = computed(() => {
  return {
    selectedRowKeys: state.selectedRowKeys,
    onChange: onSelectChange,
    getCheckboxProps: (record: any) => ({
      disabled: calcCheckDisable(record), // Column configuration not to be checked
      name: record.name
    })
  };
});
const calcCheckDisable = (record: any) => {
  return (
    (state.selectType === 'catalog' && !record.hasOwnProperty('modules')) ||
    (state.selectType === 'module' && record.hasOwnProperty('modules'))
  );
};
const calcCopyData = (record: any, type: any) => {
  return (
    store.copyData?.checkedDatas?.find(e => e.rid === record.rid) &&
    store.copyData.type === type
  );
};
const onSelectChange = (changeableRowKeys: string[], selectedRows: any) => {
  state.selectedRowKeys = changeableRowKeys;
  state.selectedRowDatas = selectedRows;
  if (!state.selectedRowDatas.length) {
    state.selectType = null;
  } else if (state.selectedRowDatas[0].hasOwnProperty('modules')) {
    state.selectType = 'catalog';
  } else {
    state.selectType = 'module';
  }
  console.log('勾选行', selectedRows);
};
const customRow = (record: any) => {
  return {
    style: {
      cursor: 'pointer',
      backgroundColor: store.copyData?.checkedDatas?.find(
        e => e.rid === record.rid
      )
        ? app.darkMode === 'light'
          ? '#E6F4FF'
          : '#858585'
        : token.colorBgContainer
    },
    onClick: (event: any) => {
      state.selectedRowData = record;
    }
  };
};
onMounted(() => {
  //console.log('onMounted')
});
watchEffect(() => {
  state.catalogs = klona(store.accountList[store.accountIndex].catalogs);
  state.catalogs.forEach((e, i) => {
    e.index = i;
    e.modules.forEach((mo, mi) => {
      mo.index = mi;
      mo.parentIndex = i;
    });
  });
});
function batchData(
  type: 'copy' | 'cut' | 'remove' | 'paste' | 'withdraw',
  data?: BaseInfoDto
) {
  let CVProps: CVItemPropsNewDto = {} as CVItemPropsNewDto;
  let curType = null;
  if (data) {
    curType = data.hasOwnProperty('modules') ? 'catalog' : 'module';
  }
  switch (type) {
    case 'paste':
    case 'withdraw':
      if (!store.copyData?.type) {
        message.warning('剪贴板为空，请先复制或剪切数据！');
        return;
      }
      CVProps = {
        menuType: curType as any,
        type: type as any,
        checkedDatas: data ? [data] : [],
        isMultiple: false,
        accountIndex: store.accountIndex
      };
      break;
    default:
      CVProps = {
        menuType: state.selectType as any,
        type: type as any,
        checkedDatas: state.selectedRowDatas.map(e => toRaw(e)),
        isMultiple: true,
        accountIndex: store.accountIndex
      };
      break;
  }
  console.log(curType, CVProps);
  AccountHelper.handleItemCVNew(type, CVProps, route, () => {
    console.log('批量操作成功！', CVProps);
    state.selectedRowKeys = [];
    state.selectedRowDatas = [];
  });
}
</script>
<style scoped lang="less">
:deep(.ant-checkbox-wrapper) {
  border: none;
}
</style>
