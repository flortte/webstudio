import { ActivatedRouteType } from '#/menu';
import { useAppStore } from '@/store/modules/app';
import { BaseInfoDto, FieldIconData, TreeNodeDto } from '../account-model';
import { WithNil } from '../basic-model';
import { BasicDataType } from '../properties-model';
import { SystemTreeDatas } from './sys_tree';

const app = useAppStore();

/** 根节点类型 */
export type RootTreeNodeType = 'dictionaries' | 'space' | 'system';

export const MainTreeDatas: TreeNodeDto[] = [
  {
    key: 'dictionaries',
    title: '业务字典',
    children: [],
    visible: true,
    customData: null
  },
  {
    key: 'space',
    title: '业务空间',
    children: [],
    visible: true,
    customData: null
  },
  {
    key: 'system',
    title: '系统表',
    children: SystemTreeDatas.children as TreeNodeDto[],
    visible: true,
    customData: null
  }
];
/** 字段集默认系统字段 */
export const GroupDefaultSystemFields: TreeNodeDto[] = [
  {
    key: 'sid',
    title: 'sid',
    children: [],
    visible: true,
    customData: null
  },
  {
    key: 'rid',
    title: 'rid',
    children: [],
    visible: true,
    customData: null
  },
  {
    key: 'pid',
    title: 'pid',
    children: [],
    visible: true,
    customData: null
  },
  {
    key: 'sort_id',
    title: 'sort_id',
    children: [],
    visible: true,
    customData: null
  },
  {
    key: 'cid',
    title: 'cid',
    children: [],
    visible: true,
    customData: null
  },
  {
    key: 'uid',
    title: 'uid',
    children: [],
    visible: true,
    customData: null
  },
  {
    key: 'ctime',
    title: 'ctime',
    children: [],
    visible: true,
    customData: null
  },
  {
    key: 'mtime',
    title: 'mtime',
    children: [],
    visible: true,
    customData: null
  }
];

/** 模块默认系统字段 */
export const ModuleDefaultSystemFields: TreeNodeDto[] = [
  {
    key: 'sid',
    title: 'sid',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtString'
  },
  {
    key: 'cid',
    title: 'cid',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtString'
  },
  {
    key: 'rid',
    title: 'rid',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtString'
  },
  {
    key: 'uid',
    title: 'uid',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtString'
  },
  {
    key: 'cat_id',
    title: 'cat_id',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtString'
  },
  {
    key: 'ctime',
    title: 'ctime',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtString'
  },
  {
    key: 'mtime',
    title: 'mtime',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtString'
  },
  {
    key: 'have_attachment',
    title: 'have_attachment',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtBoolean'
  },
  {
    key: 'have_reminder',
    title: 'have_reminder',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtBoolean'
  },
  {
    key: 'archived',
    title: 'archived',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtBoolean'
  },
  {
    key: 'workflow_state',
    title: 'workflow_state',
    children: [],
    visible: true,
    customData: null,
    field_type: 'dtString'
  }
  // {
  //   key: 'state',
  //   title: 'state',
  //   children: [],
  //   visible: true,
  //   customData: null
  // }
];
/** 根据字段类型展示不同图标 */
export const getFieldIcon = (item: BaseInfoDto) => {
  let params: any = FieldIconData;
  if (Object.hasOwnProperty.call(item, 'is_table')) {
    if (!item.is_table) {
      return 'a-24gl-folder';
    } else {
      return 'odbc';
    }
  } else {
    return params[item.data?.data_type || item.data_type] || 'fileText';
  }
};
/** 根据菜单类型展示不同图标 */
export const getMenuIcon = (type: WithNil<ActivatedRouteType>) => {
  if (!type) return 'fileText';
  let params: any = {
    model: 'DMODEL',
    space: 'shikong-kongjianxuanzhong',
    link: 'md-link',
    fill: 'md-color-fill',
    query: 'md-search',
    permission: 'authority',
    language: 'abc',
    module: 'wj-wj-1',
    'module-function': '24gl-folderShare',
    catalog: 'a-24gl-folder',
    'dictionaries-title': 'benshubook122',
    dictionaries: 'shujuzidian',
    'dictionaries-field': 'fileText',
    groups: 'shujukupeizhi',
    group: 'shujukupeizhi',
    field: 'fileText',
    'app-design': 'shujukupeizhi'
  };
  return params[type];
};
// 只计算fill
export const calcFillColorOnly = (e: BaseInfoDto) => {
  return e?.inherit_from_parent
    ? '#2b85e4'
    : app.darkMode === 'light'
    ? e.disabled
      ? '#C4C4C4'
      : '#333333'
    : e.disabled
    ? '#5b5d67'
    : '#e8e5df';
};
