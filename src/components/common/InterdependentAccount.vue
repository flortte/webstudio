<template>
  <div class="m-r-20">
    <div class="search-input">
      <a-input
        style="width: 30%"
        v-model:value="state.inputValue"
        placeholder="请输入.."
        @pressEnter="findList"
      >
        <template #suffix>
          <SearchOutlined />
        </template>
      </a-input>
    </div>
    <div class="flex" style="width: 100%; justify-content: right">
      <a-table
        id="sortableRef"
        :size="size"
        :style="state.tableStyle"
        bordered
        :loading="state.loading"
        :columns="columns"
        rowKey="ID"
        :data-source="state.list"
        :customRow="customRow"
        @change="themeChangeListener"
      >
        <template #bodyCell="{ column, text, record }">
          <template v-if="column.dataIndex === 'operation'">
            <DownloadOutlined title="点击下载" @click="download(record)" />
          </template>
        </template>
      </a-table>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { reactive, onMounted, watchEffect, computed, nextTick, ref } from 'vue';
import { SearchOutlined, DownloadOutlined } from '@ant-design/icons-vue';
import { useAccountListStoreWithOut } from '@/store/modules/account';
import { useRoute, useRouter } from 'vue-router';
import { ColumnType } from 'ant-design-vue/lib/table';
import { useAppStore } from '@/store/modules/app';
import { message, theme } from 'ant-design-vue';
import { DesignHelper } from '@/utils/design-helper';
import { DownloadProject } from '@/api/project';
import { isNil } from 'lodash-es';

defineOptions({ name: 'InterdependentAccount' });

const store = useAccountListStoreWithOut();
const route = useRoute();
const router = useRouter();
const app = useAppStore();
const { useToken } = theme;
const { token } = useToken();

const props = defineProps({
  size: {
    type: String,
    default: 'large'
  },
  mode: {
    type: String,
    default: ''
  },
  mergeList: {
    type: Array,
    default: []
  }
});
const emits = defineEmits<{
  handleDbClick: [data: any]; // 具名元组语法
}>();

const columns: ColumnType[] = [
  // {
  //   title: '拖拽栏',
  //   dataIndex: 'operation',
  //   width: 120
  // },
  {
    title: 'ID',
    dataIndex: 'ID',
    width: 180
  },
  {
    title: '名称',
    dataIndex: 'Name'
  },
  {
    title: '发布日期',
    dataIndex: 'PublishDate',
    ellipsis: true,
    width: 200
  },
  {
    title: '作者',
    dataIndex: 'Publisher',
    width: 100
  },
  {
    title: '版本号',
    dataIndex: 'Version',
    width: 100
  },
  {
    title: '下载操作',
    dataIndex: 'operation',
    align: 'center',
    width: 100
  }
];
const themeBtn = ref();
const selectRow = (event: any, record: any) => {
  state.selectedRowData = record;
  if (event.type === 'dblclick') {
    emits('handleDbClick', record);
  }
};
const customRow = (record: any) => {
  return {
    style: {
      cursor: 'pointer'
    },
    onClick: (event: any) => {
      selectRow(event, record);
    },
    onDblclick: (event: any) => {
      selectRow(event, record);
    }
  };
};

type dataType = {
  inputValue: string;
  list: any[];
  regularList: any[];
  loading: boolean;
  selectedRowKeys: string[];
  selectedRowData: Record<string, any>;
  tableStyle: any;
};

const state = reactive<dataType>({
  inputValue: '',
  list: [],
  regularList: [],
  loading: false,
  selectedRowKeys: [],
  selectedRowData: {},
  tableStyle: { backgroundColor: 'transparent', width: '55vw' }
});

onMounted(() => {
  nextTick(() => {
    // initSortable();
    themeBtn.value = document.getElementById('theme-button');
    themeBtn.value?.addEventListener('click', themeChangeListener);
  });
});
const themeChangeListener = () => {
  setTimeout(() => {
    if (props.mode === 'home') {
      state.tableStyle = {
        backgroundColor: 'transparent',
        color: app.darkMode === 'light' ? '#3A4050' : '#ffffff',
        // height: '80vh',
        width: '55vw',
        backdropFilter: ' blur(2px)'
      };
      const eles = document.getElementsByClassName('ant-table-cell');
      Array.prototype.forEach.call(eles, (e, i) => {
        // console.log(e, e.tagName);
        if (e.tagName === 'TD') {
          e.style.backgroundColor =
            app.darkMode === 'light'
              ? 'rgba(255, 255, 255, 0.7)'
              : 'rgba(19, 19, 19, 0.7)';
          e.style.color = app.darkMode === 'light' ? '#3A4050' : '#ffffff';
          e.style.borderBottom =
            app.darkMode === 'light'
              ? '1px solid #DBE8E8 !important'
              : '1px solid #414141 !important';
        } else if (e.tagName === 'TH') {
          e.style.backgroundColor =
            app.darkMode === 'light' ? '#3A4050' : 'rgba(19, 19, 19, 0.8)';
          e.style.color = app.darkMode === 'light' ? '#D5D2DC' : '#ffffff';
        }
        e.style.backdropFilter = ' blur(3px)';
        e.style.borderInlineEnd = 'none';
      });
    }
  }, 10);
};
watchEffect(() => {
  state.list = props.mergeList;
  setTimeout(() => {
    themeChangeListener();
  }, 50);
});

function findList() {
  const list: any[] = props.mergeList;
  const arr: any = [];
  console.log(state.inputValue);
  if (state.inputValue.trim() != '' && !isNil(state.inputValue.trim())) {
    const data = state.inputValue.trim();
    list.forEach(item => {
      if (
        item.Name.includes(data) ||
        item.ID.includes(data) ||
        item.Publisher.includes(data)
      ) {
        arr.push(item);
      }
    });
    state.list = arr;
  } else {
    state.list = list;
  }
  themeChangeListener();
}
function download(data: any) {
  const dto = {
    id: data.ID,
    version: data.Version,
    type: '>'
  };
  const user = JSON.parse(localStorage.getItem('login_user') || '');
  Object.assign(dto, user);
  console.log(dto);
  const hide = message.loading('账套下载中......', 0);
  DownloadProject(dto)
    .then((res: any) => {
      // store.setAccountList('set', res);
      message.success('下载账套成功');
      console.log('下载账套成功', res);
      // 创建Blob对象并触发下载
      // return res.data.blob().then(blob => {
      //   const url = URL.createObjectURL(blob);
      //   const a = document.createElement('a');
      //   a.href = url;
      //   a.download = res.headers
      //     .get('content-disposition')
      //     .split('filename=')[1]; // 提取文件名
      //   document.body.appendChild(a);
      //   a.click();
      //   URL.revokeObjectURL(url);
      // });
      DesignHelper.downloadByContent(
        res.data,
        `${data.ID}.zip`,
        'application/zip'
      );
      // store.selectLeft('home');
      // store.changeRoute();
      hide();
    })
    .catch(() => {
      hide();
    });
}
</script>
<style scoped lang="less">
.search-input {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}
:deep(.ant-table-container) {
  border-inline-start: none !important;
}
:deep(.ant-table-content > table) {
  border-top: none !important;
}
/* 彻底解决闪白 */
:deep(.ant-table-tbody > tr > td) {
  // background: inherit !important;
  transition: none !important;
  border-bottom: 1px solid #b4b9bd;
}
</style>
