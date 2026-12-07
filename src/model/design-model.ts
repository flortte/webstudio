import { SelectItemDto, SelectableDto, WithNil } from './basic-model';

/** app可拖动设计类型 */
export type appDesignType = 'module' | 'widget' | 'layer';
export type appPropsType = 'module' | 'group' | 'field';
export type AppDesignPageType = 'view' | 'edit' | 'custom';
export type AppDesignTemplateType =
  | 'SimpleQueryTemplate'
  | 'StandardEditTemplate';
export type DesignFieldType =
  | 'boolean'
  | 'string'
  | 'date'
  | 'number'
  | 'select'
  | 'multi-select'
  | 'custom-select'
  | 'javascript'
  | 'json'
  | 'css'
  | 'color'
  | 'button'
  | 'popConfirm'
  | 'boolean'
  | 'template'
  | 'any'
  | 'selectInstance'
  | 'selectIcon';
/** 组件类型:通用组件、容器组件、输入组件、展示组件 */
export type ComponentResourceType =
  | 'page'
  | 'general'
  | 'input'
  | 'display'
  | 'container'
  | 'special'
  | 'void';

/** 设计器组件类型 */
export enum DesignerComponentType {
  /********* 通用组件: general *******************/
  Button = 'button',
  ButtonGroup = 'button-group',
  Text = 'text',
  Icon = 'icon',
  Radio = 'radio',
  Divider = 'divider',
  Tag = 'tag',
  Avatar = 'avatar',
  Badge = 'badge',
  /********* 容器组件: container ********************/
  /** 栅格 */
  Grid = 'grid',
  ChildGrid = 'child-grid',
  /** 页面布局 */
  Layout = 'layout',
  /** 选项卡组件 */
  Tabs = 'tabs',
  ChildTab = 'child-tab',
  /** 基础表单组件 */
  Form = 'form',
  FormItem = 'form-item',
  Card = 'card',
  Div = 'div',
  Modal = 'modal',
  Drawer = 'drawer',
  DropdownMenu = 'dropdown-menu',
  ChildDropdownMenu = 'child-dropdown-menu',
  Popover = 'popover',
  Upload = 'upload',
  Collapse = 'collapse',
  ChildCollapse = 'child-collapse',
  Table = 'table',
  TableItem = 'table-item',
  Spin = 'spin',
  Menu = 'menu',
  Breadcrumb = 'breadcrumb',
  // ChildBreadcrumb = 'child-breadcrumb',
  /***************输入组件: input ******************/
  /** 基础输入框 */
  Input = 'input',
  Search = 'search',
  /** 基础密码输入框 */
  Password = 'password',
  MultiInput = 'multi-input',
  NumberInput = 'number-input',
  Selector = 'selector',
  // Autocomplete = 'autocomplete',
  Switch = 'switch',
  Checkbox = 'checkbox',
  Date = 'date',
  Time = 'time',
  DateRange = 'date-range',
  Cascader = 'cascader',
  /**************展示组件: display ********************/
  Tree = 'tree',
  Image = 'image',
  Timeline = 'timeline',
  Echarts = 'echarts',
  QrCode = 'qr-code',
  Flowchart = 'flowchart',
  Alert = 'alert',
  Segmented = 'segmented',
  /**************特殊组件: special ********************/
  ScrollList = 'scroll-list',
  RightExtra = 'right-extra',
  RefreshList = 'refresh-list',
  SwipeCell = 'swipe-cell',
  FloatPanel = 'float-panel',
  CardHeader = 'card-header',
  CardContents = 'card-contents',
  Field = 'field'
}
/** 字段数据源类型：'手动输入'|'接口获取'|'选择预设类型'|'自定义' */
export type FieldSourceType = 'typein' | 'out' | 'default' | 'customize';
export type DesignConfigType = 'props' | 'styles' | 'events';
export type DesignJsonStatusType = 'init' | 'saved' | 'designing';
// 设计节点操作类型
export type NodeOpType = 'copy' | 'up' | 'down' | 'remove' | 'reset';

/** `selector`展示模式，默认为`2`
 * @description
 * `0`表示展示`Value`和`Text`；
 * `1`表示只展示`Value`；
 * `2`表示只展示`Text`；
 * `3`表示展示`Text`和`Value`；
 */
export type DisplayMode = 0 | 1 | 2 | 3;
/** 字段类型 */
export const FieldTypeData: SelectItemDto[] = [
  { Text: '字符串', Value: 'string' },
  { Text: '是/否', Value: 'boolean' },
  { Text: '数字', Value: 'number' },
  { Text: '时间', Value: 'time' },
  { Text: '日期', Value: 'date' },
  { Text: '数据格式化', Value: 'array' }
];
/** 输入组件：类型+对应名称映射关系 */
export const InputComponentMappedData: SelectItemDto[] = [
  { Text: '字符串', Value: DesignerComponentType.Input },
  { Text: '数字', Value: DesignerComponentType.NumberInput },
  { Text: '密码', Value: DesignerComponentType.Password },
  { Text: '文本域', Value: DesignerComponentType.MultiInput },
  { Text: '下拉选择框', Value: DesignerComponentType.Selector },
  { Text: '级联下拉框', Value: DesignerComponentType.Cascader },
  // { Text: '树型下拉框', Value: DesignerComponentType.TreeSelector },
  // { Text: '自定义选择框', Value: DesignerComponentType.CustomizeSelector },
  // { Text: '自定义完成(查询)', Value: DesignerComponentType.CustomizeAutocomplete },
  { Text: '开关', Value: DesignerComponentType.Switch },
  { Text: '单选框', Value: DesignerComponentType.Radio },
  { Text: '复选框', Value: DesignerComponentType.Checkbox },
  { Text: '年月周日选择', Value: DesignerComponentType.Date },
  { Text: '时间选择', Value: DesignerComponentType.Time },
  { Text: '日期范围', Value: DesignerComponentType.DateRange }
  // { Text: '日期忽略', Value: DesignerComponentType.DateIgnore },
  // { Text: '数字键盘', Value: DesignerComponentType.NumericKeyboard }
];
/** 小组件类型 */
export class BaseWidgetDto {
  constructor(
    public key: string,
    public label: string,
    public children?: BaseWidgetDto[],
    public icon?: string
  ) {}
}
export class DynamicInterfaceDto {
  constructor(
    /** 数据源类型:手动输入|接口获取 */
    public sourceType: FieldSourceType,
    /** 数据源中的取值 */
    public sourceValue?: string,
    /** 数据源中的Text */
    public sourceText?: string,
    /** 不使用接口，而是使用自定义数据源 */
    public datas?: any | null,
    public description?: WithNil<string>
  ) {}
}
/** 组件属性配置项模型 */
export interface ComponentFieldSettingDto {
  /** 属性名称 */
  name: string;
  /** 展示名称 */
  displayName: string;
  /** 类型 */
  type: DesignFieldType;
  /** 默认取值 */
  defaultValue?: WithNil<any>;
  /** 必填 */
  require?: boolean;
  /** 占位符 */
  placeholder?: string;
  /** 提示信息 */
  tooltip?: string;
  options?: SelectItemDto[];
  /** 选项可添加 */
  addable?: boolean;
  /** 是否只读 */
  disabled?: boolean;
  /** 选项的生成函数 */
  // optionsCreator?(page: RhPage, host?: RhSafeAny): Observable<RhSelectItem[]>;
  /** 分组key值 */
  groupKey?: string;
  /** 分组名称 */
  groupName?: string;
  /** 附加数据 */
  extra?: any;
  /** 高级配置 */
  config?: DynamicInterfaceDto;
  /** 启用自定义运算模式 */
  enableDynamicValue?: boolean;
  /** 启用自定义模板 */
  enableCustomTemplate?: boolean;
}
/** 用于存储的组件JSON schema模型 */
export interface ComponentSchemaDto extends SelectableDto {
  /** 页面key，根节点才有，编码规则：模块名称_(view/edit)，保证唯一 */
  pageKey?: string;
  /** 页面类型，根节点才有 */
  pageMode?: AppDesignPageType;
  /** 唯一标识，一般自动生成guid */
  key: string;
  /** 组件类型 */
  type: ComponentResourceType;
  /** 组件英文编码，可自定义 */
  name: string;
  /** 组件中文显示名称 */
  displayName: string;
  /** 父节点Key */
  parent: string | null;
  /** 子节点配置 */
  children: ComponentSchemaDto[];
  /** 功能权限 */
  functionAuth?: string;
  /** 组件中文描述 */
  description?: string;
  /** 是否嵌套有子容器 */
  hasChildContainer?: boolean;
  /** 组件类对应的标识 */
  componentType?: WithNil<DesignerComponentType>;
  /** 组件数据 */
  componentData?: WithNil<any>;
  /** 组件属性 */
  componentProps?: WithNil<Record<string, any>>;
  /** 组件事件 */
  componentEvents?: WithNil<Record<string, any>>;
  /** 组件样式 */
  componentStyles?: WithNil<Record<string, any>>;
  /** 子页面配置 */
  subPages?: ComponentSchemaDto[];
}
/** 模板数据结构模型 */
export class TemplateSchemaDto {}
/** 组件资源库中的组件模型 */
export interface ComponentResourceDto extends DisplayDtoWithIcon {
  /** 组件类型:基础组件、动态组件、业务组件、模板组件 */
  type: ComponentResourceType;
  /** 是否包含子容器
   * @description 包含子容器的`container`组件，会在拖动时自动初始化子容器JSON数据
   */
  hasChildContainer?: boolean;
  /**
   * 是否需要附加容器
   * @description 包含附加容器的组件，用于可插入template模板区域的组件
   */
  hasExtraContainer?: boolean;
  /** 组件类 */
  component: any;
  /** templateRef */
  templateRef?: any;
  /** 组件配置 */
  config?: WithNil<Record<string, any>>;
  /** 针对`template`类型组件池的json schema数据 */
  jsonSchemaData?: string;
  /** 可选是唯一性标识 */
  key?: string;
  /** (模板)分类 */
  category?: string;
  /** 是否隐藏
   * @description 一些弃用的组件，不能马上删除，需要先隐藏
   */
  hide?: boolean;
}
export class DisplayDtoWithIcon extends SelectableDto {
  // /** 关联字段 */
  // public relatedDatas?: string[];
  /** 显示图标 */
  public icon?: string;
  // /** 是否使用自定义图标 */
  // public customizedIcon?: boolean;
  public description?: string;
  constructor(
    /** 名称,需要确保唯一 */
    public name: DesignerComponentType | string,
    /** 显示名称 */
    public displayName: string
  ) {
    super();
  }
}
/** 组件池数据模型 */
export interface ComponentPoolDataDto extends DisplayDtoWithIcon {
  children: ComponentResourceDto[];
  active: boolean;
  hide?: boolean;
  /** 类型 */
  type?: ComponentResourceType;
}

/** APP设计稿存储状态 */
// export class AppDesignStoreDto {
//   constructor(
//     public jsonData: WithNil<ComponentSchemaDto>,
//     public status: DesignJsonStatusType
//   ) {}
//   static create(
//     jsonData: WithNil<ComponentSchemaDto>,
//     status: DesignJsonStatusType
//   ): AppDesignStoreDto {
//     return new AppDesignStoreDto(jsonData, status);
//   }
// }

/** formItem模型 */
export class BasicFormItemConfigDto extends SelectableDto {
  constructor(
    /** 键值 */
    public fieldKey: string,
    /** 键名 */
    public fieldName: string,
    /** 字段类型 */
    public fieldType: string,
    /** 是否必填 */
    public isRequired: boolean,
    /** 是否自增 */
    public autoIncrement: boolean,
    /** 自增是否允许删除 */
    // enableDeleteIncrement: boolean;
    /** 是否显示 */
    public visible: boolean,
    /** 是否单行显示 */
    public singleRow: boolean,
    /** 是否自定义宽度 */
    public customizeSetSpan: boolean,
    /** 字段类型 */
    // public compType: string,
    /** 分组编码 */
    public groupKey?: WithNil<string>,
    /** 分组名称 */
    public groupName?: WithNil<string>,
    /** 分组所属表单键值 */
    public groupByFormKey?: WithNil<string>,
    /** 高级配置 */
    public config?: any
  ) {
    super();
  }
  static create(
    name?: string,
    displayName?: string,
    fieldType?: string
  ): BasicFormItemConfigDto {
    return new BasicFormItemConfigDto(
      name || '',
      displayName || '',
      fieldType || 'input',
      false,
      false,
      true,
      false,
      false,
      null,
      null,
      null,
      null
    );
  }
}
export type defaultSizeType = 'small' | 'large' | 'default';
export type buttonSizeType = 'small' | 'large' | 'normal' | 'mini';
export const convertStyleList = [
  'gap',
  'padding',
  'paddingTop',
  'paddingLeft',
  'paddingRight',
  'paddingBottom',
  'margin',
  'marginTop',
  'marginLeft',
  'marginRight',
  'marginBottom'
];
export const GapStyleMapData: Record<defaultSizeType, string> = {
  small: '10px',
  large: '18px',
  default: '14px'
};
export const PaddingStyleMapData: Record<defaultSizeType, string> = {
  small: '12px',
  large: '18px',
  default: '14px'
};
export const ButtonSizeMapData: Record<buttonSizeType, string> = {
  small: 'small',
  large: 'large',
  normal: 'middle',
  mini: 'small'
};
