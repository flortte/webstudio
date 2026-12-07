import { BaseInfoDto } from '../account-model';
import { AccountActionMenuDto, MenuNodeDto } from '../menu-model';

export const MainMenu: MenuNodeDto[] = [
  {
    key: 'model',
    label: '业务模型',
    disabled: false,
    hasChildren: true,
    children: [
      {
        key: 'project',
        label: '账套名',
        disabled: false,
        hasChildren: true,
        children: [
          {
            key: 'dictionaries',
            label: '业务字典',
            disabled: false,
            hasChildren: true
          },
          {
            key: 'space',
            label: '业务空间',
            disabled: false,
            hasChildren: true
          },
          {
            key: 'permission',
            label: '权限',
            disabled: false,
            hasChildren: false
          },
          {
            key: 'language',
            label: '语言资源',
            disabled: false,
            hasChildren: false
          }
        ]
      }
    ]
  }
];
export const ModuleMenu: MenuNodeDto[] = [
  {
    key: 'groups',
    label: '字段集',
    disabled: false,
    hasChildren: true
  },
  {
    key: 'fill',
    label: '数据填充',
    disabled: false,
    hasChildren: true
  },
  {
    key: 'link',
    label: '数据链接',
    disabled: false,
    hasChildren: true
  },
  {
    key: 'query',
    label: '数据查询',
    disabled: false,
    hasChildren: true
  }
  // {
  //   key: 'app-design',
  //   label: '移动APP设计',
  //   disabled: false,
  //   hasChildren: true
  // }
];
export const AccountActionMenu: AccountActionMenuDto[] = [
  {
    title: '账套保存',
    type: 'save',
    divided: false
  },
  {
    title: '账套管理',
    type: 'history',
    divided: true
  },
  // {
  //   title: '模块管理',
  //   type: 'moduleManage',
  //   divided: true
  // },
  {
    title: '新建账套',
    type: 'add',
    divided: false
  },
  {
    title: '打开新版账套(zip)',
    type: 'upload',
    divided: false
  },
  {
    title: '打开旧版账套(xml)',
    type: 'uploadOld',
    divided: false
  },
  {
    title: '历史账套',
    type: 'record',
    divided: false
  },
  {
    title: '选择合并账套',
    type: 'merge',
    divided: false
  },
  {
    title: '合并账套信息',
    type: 'info',
    divided: false
  },
  {
    title: '账套校验',
    type: 'check',
    divided: false
  }
];

export const ContextMenuData: MenuNodeDto[] = [
  {
    key: 'copy',
    label: '复制',
    disabled: false
  },
  {
    key: 'paste',
    label: '粘贴',
    disabled: true
  },
  {
    key: 'cut',
    label: '剪切',
    disabled: false
  },
  {
    key: 'edit',
    label: '编辑',
    disabled: false
  },
  {
    key: 'remove',
    label: '删除',
    disabled: false
  }
];

export const moduleTypeData: BaseInfoDto[] = [
  {
    rid: 'groups',
    name: '字段集',
    caption: '字段集',
    disabled: false,
    inherit_from_parent: false
  },
  {
    rid: 'fill',
    name: '填充',
    caption: '填充',
    disabled: false,
    inherit_from_parent: false
  },
  {
    rid: 'link',
    name: '链接',
    caption: '链接',
    disabled: false,
    inherit_from_parent: false
  },
  {
    rid: 'query',
    name: '查询',
    caption: '查询',
    disabled: false,
    inherit_from_parent: false
  }
  // {
  //   rid: 'design',
  //   name: '移动APP设计',
  //   caption: '移动APP设计',
  //   disabled: false,
  //   inherit_from_parent: false
  // }
];
export const displayListModeData = [
  {
    value: 'tiled',
    payload: {
      name: '平铺',
      icon: 'AppstoreOutlined'
    }
  },
  {
    value: 'list',
    payload: {
      name: '列表',
      icon: 'UnorderedListOutlined'
    }
  }
];
