import { uuid } from "@/utils/uuid";
import { SelectItemDto, WithNil } from "./basic-model";
import {
  AccountCheckErrorType,
  AccountCheckObjType,
  AdvancedPropertiesDto,
  AlignmentType,
  BasicDataType,
  BehaviorPropertiesDto,
  ButtonPropertiesDto,
  DBPropertiesDto,
  DataPropertiesDto,
  DataSummaryType,
  EncryptionType,
  FieldEditPropertiesDto,
  FieldSearchPropertiesDto,
  FieldViewPropertiesDto,
  GroupEditPropertiesDto,
  GroupSearchPropertiesDto,
  GroupViewPropertiesDto,
  MajorCategoryType,
  MenuOpType,
  OutPutSortKindType
} from "./properties-model";
import { ActivatedModuleType, ActivatedRouteType } from "#/menu";
import { FormItemType, ListContentEditorType } from "#/form";
import { ComponentSchemaDto } from "./design-model";
import { EventDataNode } from "ant-design-vue/es/tree";

// 逻辑运算符类型数据
export const OperatorTypeData = ["+", "-", "*", "/", "|", "DIV", "(", ")"];
// 算法类型数据
export const AlgorithmTypeData = [
  "Sum",
  "LUSum",
  "RUSum",
  "Min",
  "Max",
  "Count",
  "Average"
];
// 统计类型数据
export const StatisticTypeData = [
  "Sum",
  "Min",
  "Max",
  "Count",
  "Average",
  "Last"
];
// 字段类型对应图标
export const FieldIconData = {
  dtString: "md-paper",
  dtInteger: "md-medical",
  dtFloat: "md-ionic",
  dtImage: "md-images",
  dtUrl: "md-link",
  dtBoolean: "md-switch",
  dtDateTime: "md-time",
  dtMemo: "md-square-outline",
  dtBinary: "md-code-working",
  dtTimeStamp: "shijianchuo",
  module: "mn_kongjian"
};

// 编辑器类型
export const EditorType: Record<string, string> = {
  无: "None",
  表达式: "Expression",
  表达: "Expression",
  SQL: "SQL",
  sql: "SQL",
  SQL脚本: "SQLScript",
  sql脚本: "SQLScript",
  计算: "CalcField",
  统计: "StatisticField",
  固定: "Strings"
};

export class LanguagesItemDto {
  constructor(public Item: Object[]) {}
  static create(): LanguagesItemDto {
    return new LanguagesItemDto([
      {
        "@Name": "$00000804"
      },
      { "@Name": "$00000409" }
    ]);
  }
}
export class UIPropertiesDto {
  constructor(public Languages: LanguagesItemDto) {}
  static create(): UIPropertiesDto {
    return new UIPropertiesDto(LanguagesItemDto.create());
  }
}
/** 基础信息模型 */
export class BaseInfoDto {
  public name: string = "";
  public rid: string = uuid(32);
  public caption: string = "";
  // public languages: Record<string, string> = {};
  public disabled: boolean = false;
  public inherit_from_parent: boolean = false;
  [prop: string]: any;
}
/** 目录文件夹信息模型 */
export class CatalogInfoDto extends BaseInfoDto {
  constructor(public modules: ModuleInfoDto[]) {
    super();
  }
  static create(): CatalogInfoDto {
    const dto = new CatalogInfoDto([]);
    dto.name = dto.caption = "未命名文件夹";
    return dto;
  }
}
/** 业务字典信息模型 */
export class DictionariesInfoDto extends BaseInfoDto {
  constructor(
    public table_name: string,
    public fields: FieldInfoDto[],
    public edit: GroupEditPropertiesDto
  ) {
    super();
  }
  static create(): DictionariesInfoDto {
    const dto = new DictionariesInfoDto(
      "Table",
      [],
      GroupEditPropertiesDto.create()
    );
    dto.name = dto.caption = "未命名业务字典";
    return dto;
  }
}
/** 模块信息模型 */
export class ModuleInfoDto extends BaseInfoDto {
  constructor(
    public table_name: string,
    public encryption: EncryptionType,
    // 字段集
    public groups: GroupInfoDto[],
    // 填充
    public Fills: FillInfoDto[],
    // 链接
    public Links: LinkInfoDto[],
    // 查询
    public Queries: QueryInfoDto[],
    public advance_search: boolean,
    // 高级属性
    public advanced: AdvancedPropertiesDto,
    // 应用属性
    public behavior: BehaviorPropertiesDto,
    // 标题字段
    public title_field: string,
    // 用户自定义
    public user_define: boolean,
    // SQL
    public view_sql: string,
    // 新增APP设计属性
    public app_view: AppViewModuleDesignDto,
    public app_edit: AppEditDesignDto
  ) {
    super();
  }
  static create(): ModuleInfoDto {
    const dto = new ModuleInfoDto(
      "Table",
      "etGeneral",
      [],
      [],
      [],
      [],
      false,
      AdvancedPropertiesDto.create(),
      BehaviorPropertiesDto.create(),
      "",
      false,
      "",
      AppViewModuleDesignDto.create(),
      {}
    );
    dto.name = dto.caption = "未命名业务模块";
    return dto;
  }
}
/** APP端设计基础视图属性 */
export class AppViewDesignDto {
  [prop: string]: any;
}
/** APP端设计基础编辑属性 */
export class AppEditDesignDto {
  [prop: string]: any;
}
/** APP端设计模块视图属性 */
export class AppViewModuleDesignDto extends AppViewDesignDto {
  constructor(public visible: boolean) {
    super();
  }
  static create(): AppViewModuleDesignDto {
    return new AppViewModuleDesignDto(true);
  }
}

/** 字段集信息模型 */
export class GroupInfoDto extends BaseInfoDto {
  constructor(
    // 是否子表
    public is_table: boolean,
    // 查询
    public fields: FieldInfoDto[],
    // 高级属性
    public advanced: AdvancedPropertiesDto,
    // 数据库
    public db: DBPropertiesDto,
    // 编辑
    public edit: GroupEditPropertiesDto,
    // 查询
    public search: GroupSearchPropertiesDto,
    // 视图
    public view: GroupViewPropertiesDto,
    // 新增APP设计属性
    // public app_view: AppViewDesignDto,
    public app_edit: AppEditGroupDesignDto
  ) {
    super();
  }
  static create(): GroupInfoDto {
    return new GroupInfoDto(
      false,
      [],
      AdvancedPropertiesDto.create(),
      DBPropertiesDto.create(),
      GroupEditPropertiesDto.create(),
      GroupSearchPropertiesDto.create(),
      GroupViewPropertiesDto.create(),
      // {},
      AppEditGroupDesignDto.create()
    );
  }
}
/** APP端设计字段视图属性 */
export class AppEditGroupDesignDto extends AppViewDesignDto {
  constructor(
    public columns: number,
    public preview_columns: number,
    public enabled: boolean,
    public visible: boolean,
    public read_only: boolean
  ) {
    super();
  }
  static create(): AppEditGroupDesignDto {
    return new AppEditGroupDesignDto(1, 3, true, true, false);
  }
}
/** 填充信息模型 */
export class FillInfoDto extends BaseInfoDto {
  constructor(
    // 特性 OpAttributesType 字符类型的字符数组
    public attributes: string,
    public attributesList: string[],
    // 查询
    public button: ButtonPropertiesDto,
    // 参数
    public params: FillParamsDto[],
    // 属性
    public properties: FillConditionPropertiesDto,
    public properties_class_name: WithNil<ListContentEditorType>
  ) {
    super();
  }
  static create(): FillInfoDto {
    const dto = new FillInfoDto(
      "[]",
      [],
      ButtonPropertiesDto.create(),
      [],
      FillConditionPropertiesDto.create(),
      "None"
    );
    dto.name = dto.button.caption = "未命名填充";
    return dto;
  }
}
export class FillParamsDto extends BaseInfoDto {
  constructor(
    public data_type: BasicDataType,
    public default_data: WithNil<string>,
    public edit: FieldEditPropertiesDto
  ) {
    super();
  }
  static create(): FillParamsDto {
    return new FillParamsDto("dtString", null, FieldEditPropertiesDto.create());
  }
}
/** 链接信息模型 */
export class LinkInfoDto extends BaseInfoDto {
  constructor(
    // 查询
    public button: ButtonPropertiesDto,
    // 属性
    public properties: LinkConditionPropertiesDto,
    public properties_class_name: ListContentEditorType
  ) {
    super();
  }
  static create(): LinkInfoDto {
    const dto = new LinkInfoDto(
      ButtonPropertiesDto.create(),
      LinkConditionPropertiesDto.create(),
      "None"
    );
    dto.name = dto.button.caption = "未命名链接";
    return dto;
  }
}
/** 查询信息模型 */
export class QueryInfoDto extends BaseInfoDto {
  constructor(
    // 查询
    public button: ButtonPropertiesDto,
    // 属性
    public properties: QueryConditionPropertiesDto,
    public properties_class_name: ListContentEditorType,
    // 融合
    public embedded: EmbeddedDto,
    // 参数
    public params: FillParamsDto[]
  ) {
    super();
  }
  static create(): QueryInfoDto {
    const dto = new QueryInfoDto(
      ButtonPropertiesDto.create(),
      QueryConditionPropertiesDto.create(),
      "None",
      EmbeddedDto.create(),
      []
    );
    dto.name = dto.button.caption = "未命名查询";
    return dto;
  }
}
/** 字段信息模型 */
export class FieldInfoDto extends BaseInfoDto {
  constructor(
    // Name用于显示是否同步修正了其他引用
    public isSync: WithNil<boolean>,
    public edit: FieldEditPropertiesDto,
    public data: DataPropertiesDto,
    public view: FieldViewPropertiesDto,
    // 新增APP设计属性
    // public app_view: AppViewFieldDesignDto,
    public app_edit: AppEditFieldDesignDto,
    public search?: FieldSearchPropertiesDto
  ) {
    super();
  }
  static create(): FieldInfoDto {
    return new FieldInfoDto(
      null,
      FieldEditPropertiesDto.create(),
      DataPropertiesDto.create(),
      FieldViewPropertiesDto.create(),
      // AppViewFieldDesignDto.create(),
      AppEditFieldDesignDto.create(),
      FieldSearchPropertiesDto.create()
    );
  }
}
/** APP端设计字段视图属性 */
export class AppViewFieldDesignDto extends AppViewDesignDto {
  constructor(
    public show_in_grid: string,
    public summary: DataSummaryType,
    public sizing: boolean,
    public fixed: boolean,
    public alignment: AlignmentType,
    public width: number
  ) {
    super();
  }
  static create(): AppViewFieldDesignDto {
    return new AppViewFieldDesignDto(
      "",
      "skNone",
      true,
      false,
      "taLeftJustify",
      80
    );
  }
}
/** APP端设计字段视图属性 */
export class AppEditFieldDesignDto extends AppEditDesignDto {
  constructor(
    public columns: number,
    public rows: number,
    public enabled: boolean,
    public visible: boolean,
    public read_only: boolean,
    public new_line: boolean
  ) {
    super();
  }
  static create(): AppEditFieldDesignDto {
    return new AppEditFieldDesignDto(1, 1, true, true, false, false);
  }
}
/** 账套模型 */
export class AccountDto {
  constructor(
    public name: string,
    public caption: string,
    // UI属性
    public UIProperties: UIPropertiesDto,
    public languages: any,
    // 主菜单目录
    public catalogs: CatalogInfoDto[],
    // 业务字典
    public dictionaries: DictionariesInfoDto[],
    // 决策分析
    public Analysises: Object,
    public language_resources: any[],
    public permissions: BaseInfoDto[],
    public app_design: ComponentSchemaDto[],
    // 合并账套信息
    public merge_info?: any,
    // 保存路径
    public save_url?: string,
    // 保存模式
    public save_mode?: "save" | "download",
    // 启用统计字段
    public enable_trigger?: boolean,
    public description?: WithNil<string>,
    public uid?: WithNil<string>,
    // 记录打开账套页面路由
    public curRoute?: WithNil<string>,
    public curRouteType?: WithNil<string>
  ) {}
  static create(): AccountDto {
    return new AccountDto(
      "新账套",
      "新账套",
      UIPropertiesDto.create(),
      {},
      [],
      [],
      {},
      [],
      [],
      []
    );
  }
}
/** 填充脚本编辑属性模型 */
export class FillConditionPropertiesDto {
  constructor(
    public output: FillPropertiesOutputModelDto[],
    // 代码脚本
    public conditions?: string,
    // sql语句
    public sql?: string
  ) {}
  static create(): FillConditionPropertiesDto {
    return new FillConditionPropertiesDto([], "", "");
  }
}
/** 脚本输出列表模型 */
export class FillPropertiesOutputModelDto {
  public index: number = 0;
  constructor(
    public name: WithNil<string>,
    public rid: string,
    public width: number,
    public visible: boolean,
    public searchable: boolean,
    // 填充内容
    public source_field: WithNil<string>,
    // 填充对象
    public dest_field: WithNil<string>,
    // 外联条件
    public join_conditions: WithNil<string>,
    public sort_kind: WithNil<OutPutSortKindType>,
    // 算法类型
    public summary: WithNil<DataSummaryType>,
    // 数据类型
    public data_type: WithNil<BasicDataType>,
    // 标题多语言
    public languages?: any
  ) {}
  static create(): FillPropertiesOutputModelDto {
    return new FillPropertiesOutputModelDto(
      "",
      uuid(32),
      80,
      true,
      true,
      "",
      "",
      null,
      null,
      null,
      null
    );
  }
}
/** 脚本输出列表模型 */
export class outputModelDto {
  constructor(
    public name: string,
    public rid: string,
    public width: number,
    public visible: boolean,
    // 填充内容
    public source_field: string,
    // 填充对象
    public dest_field: string,
    public field_name: string,
    public display_format: string,
    public footer_summary: string
  ) {}
  static create(): outputModelDto {
    return new outputModelDto("", uuid(32), 80, true, "", "", "", "", "");
  }
}

/** 链接脚本编辑属性模型 */
export class LinkConditionPropertiesDto {
  constructor(
    // 代码脚本
    public conditions: string,
    public field_name: string,
    // sql语句
    public sql: string,
    public module: string
  ) {}
  static create(): LinkConditionPropertiesDto {
    return new LinkConditionPropertiesDto("", "", "", "");
  }
}
/** 查询脚本编辑属性模型 */
export class QueryConditionPropertiesDto {
  constructor(
    public data_link: DataLinkDto,
    public output: QueryPropertiesOutputModelDto[],
    // 代码脚本
    public conditions?: string,
    // sql语句
    public sql?: string
  ) {}
  static create(): QueryConditionPropertiesDto {
    return new QueryConditionPropertiesDto(DataLinkDto.create(), [], "", "");
  }
}
/** 脚本输出列表模型 */
export class QueryPropertiesOutputModelDto {
  public index: number = 0;
  constructor(
    public name: string,
    public rid: string,
    public width: number,
    public visible: boolean,
    public field_name: string,
    public display_format: string,
    public footer_summary: WithNil<DataSummaryType>,
    // 外联条件
    public join_conditions: WithNil<string>,
    public sort_kind: WithNil<OutPutSortKindType>,
    // 算法类型
    public summary: WithNil<DataSummaryType>,
    // 标题多语言
    public languages?: any
  ) {}
  static create(): QueryPropertiesOutputModelDto {
    return new QueryPropertiesOutputModelDto(
      "",
      uuid(32),
      80,
      true,
      "",
      "",
      null,
      null,
      null,
      null
    );
  }
}
export class EmbeddedDto {
  constructor(
    public editor_form: boolean,
    public search_form: boolean,
    public group_index: number,
    public height: number
  ) {}
  static create(): EmbeddedDto {
    return new EmbeddedDto(false, false, 0, 0);
  }
}
export class DataLinkDto {
  constructor(
    public field_name: string,
    public module: string
  ) {}
  static create(): DataLinkDto {
    return new DataLinkDto("", "");
  }
}
// 不同账套的可复用路由列表暂存
export class AccountReusableRouteDto {
  constructor(
    public accountIndex: number,
    public routeList: ReusableRouteDto[]
  ) {}
  static create(): AccountReusableRouteDto {
    return new AccountReusableRouteDto(0, []);
  }
}
export class ReusableRouteDto {
  constructor(
    public name: ActivatedRouteType,
    public displayName: string,
    public rid: string,
    public active: boolean
  ) {}
  static create(): ReusableRouteDto {
    return new ReusableRouteDto("home", "", "", false);
  }
}

export class FromAndToRouteDto {
  constructor(
    public from: WithNil<ReusableRouteDto>,
    public to: WithNil<ReusableRouteDto>
  ) {}
  static create(): FromAndToRouteDto {
    return new FromAndToRouteDto(
      ReusableRouteDto.create(),
      ReusableRouteDto.create()
    );
  }
}

export class CatalogModuleInfoDto {
  constructor(
    public module: WithNil<ModuleInfoDto>,
    public catalogIndex: number,
    public moduleIndex: number,
    public type: "select" | "update",
    public moduleSelectTime?: WithNil<string>,
    public catalog?: WithNil<CatalogInfoDto>,
    public accountIndex?: number
  ) {}
  static create(): CatalogModuleInfoDto {
    return new CatalogModuleInfoDto(null, 0, 0, "select", null, null);
  }
}
/** 基础表单项模型 */
export class BasicFormItemDto {
  // public readonly = true;
  constructor(
    public name: string,
    public label: string,
    public type: FormItemType,
    public placeholder: string,
    public visible: boolean,
    public required: boolean,
    public disabled: boolean,
    public fill?: boolean,
    public buttonText?: string,
    public data?: WithNil<string[]>,
    public options?: WithNil<any[]>,
    public hideLabel?: boolean,
    public filterOption?: WithNil<string>,
    public visibleFn?: WithNil<string>,
    public disabledFn?: WithNil<string>,
    public customSpan?: string,
    public dynamicVisible?: boolean,
    public expand?: boolean,
    public different?: boolean
  ) {}
  static create(
    name: string,
    label: string,
    type?: FormItemType
  ): BasicFormItemDto {
    return new BasicFormItemDto(
      name,
      label,
      type || "input",
      "",
      true,
      false,
      false
    );
  }
}
/** 树节点模型 */
export class TreeNodeDto {
  constructor(
    public key: string,
    public title: string,
    public children: TreeNodeDto[],
    public visible: boolean,
    public customData: any,
    public field_type?: BasicDataType,
    public type?: ActivatedModuleType,
    public icon?: string,
    public style?: object,
    public parent?: TreeNodeDto,
    public index?: number,
    public parentIndex?: number
  ) {}
  static create(
    key: string,
    title: string,
    customData?: any,
    type?: ActivatedModuleType
  ): TreeNodeDto {
    return new TreeNodeDto(key, title, [], true, customData, "dtString", type);
  }
}

/** 字段树传递数据模型 */
export class FieldTreeSelectDto {
  constructor(
    public node: EventDataNode,
    public item: BaseInfoDto,
    public isTableField: boolean,
    public expandedKeys: string[],
    public fieldType: string
  ) {}
  static create(): FieldTreeSelectDto {
    return new FieldTreeSelectDto(
      {} as EventDataNode,
      {} as BaseInfoDto,
      false,
      [],
      ""
    );
  }
}
/** 字段树多选字段模型 */
export class FieldTreeMultipleSelectDto {
  constructor(
    public rid: string,
    public name: string,
    public fullName: string,
    public type: "main" | "child"
  ) {}
  static create(): FieldTreeMultipleSelectDto {
    return new FieldTreeMultipleSelectDto("", "", "", "main");
  }
}
export const AccountCheckMappedTypeDatas: Record<AccountCheckObjType, string> =
  {
    dictionaries: "字典",
    "dictionaries-field": "字典字段",
    catalog: "文件夹",
    module: "模块",
    group: "字段集",
    field: "字段",
    fill: "填充",
    link: "链接",
    query: "查询",
    "field-items": "列表内容编辑器",
    "field-link": "编辑属性链接编辑器",
    "field-formula": "公式计算编辑器",
    permission: "权限",
    language: "语言资源",
    design: "设计属性",
    "field-editor": "字段编辑器"
  };
export const AccountCheckErrorLevelMappedDatas: Record<
  AccountCheckErrorType,
  string
> = {
  error: "错误",
  warning: "警告"
};
export const MajorCategoryTypeMappedDatas: Record<MajorCategoryType, string> = {
  dictionaries: "业务字典",
  space: "业务空间",
  permission: "权限",
  language: "语言资源"
};

/** 账套校验错误数总计模型 */
export class AccountCheckCountDto {
  constructor(
    // 主要类别
    public majorCategory: MajorCategoryType,
    // 错误总数
    public errorCount: number,
    // 警告总数
    public warningCount: number,
    public children: AccountCheckInfoDto[]
  ) {}
}
/** 账套校验对象信息模型 */
export class AccountCheckInfoDto {
  constructor(
    public rid: string,
    // 检验对象类型
    public type: AccountCheckObjType,
    // 错误值
    public errValue: WithNil<string>,
    // 所在路径
    public errPath: string,
    // 错误信息
    public errMsg: string,
    // 错误对象数据
    public errData: BaseInfoDto,
    public index: number,
    // 错误等级
    public errLevel: AccountCheckErrorType,
    // 所属文件夹，仅在业务空间下存在显示
    public belongedCatalog?: WithNil<string>,
    public parentIndex?: number
  ) {}
}
export const AccountSearchMappedTypeDatas: Record<string, string> = {
  all: "全部",
  model: "业务模型",
  dictionaries: "字典",
  "dictionaries-field": "字典字段",
  catalog: "文件夹",
  module: "模块",
  group: "字段集",
  field: "字段",
  fill: "填充",
  link: "链接",
  query: "查询",
  permission: "权限",
  language: "语言资源"
};
/** 账套全局搜索模型 */
export class AccountSearchInfoDto {
  constructor(
    public type: AccountCheckObjType,
    public name: string,
    public path: string,
    public item: BaseInfoDto,
    public index: number,
    public parentIndex?: number,
    public moIndex?: number,
    public caIndex?: number,
    public dataIndex?: number,
    public selected?: boolean,
    public fillColor?: string,
    public mode?: "click" | "dbClick"
  ) {}
}
export type ConditionalJointType = "||" | "&&";
export type RecordStatusType = "new" | "copy" | "remove";
export const ConditionalJointTypeData: SelectItemDto[] = [
  {
    Text: "或",
    Value: "||"
  },
  {
    Text: "且",
    Value: "&&"
  }
];

export type ConditionalDataSourceType =
  | "query-table"
  | "sub-table"
  | "edit-form-main"
  | "edit-form-sub";
export const ConditionalDataSourceTypeData: SelectItemDto[] = [
  // 包含查询界面的主表和子表两种情况
  {
    Text: "查询界面表格",
    Value: "query-table"
  },
  // 包含编辑界面的主表和子表两种情况
  {
    Text: "编辑界面表格",
    Value: "edit-table"
  },
  {
    Text: "编辑界面数据查询表格",
    Value: "edit-query-table"
  },
  {
    Text: "编辑界面表单",
    Value: "edit-form"
  }
  // {
  //   Text: '编辑子表表单',
  //   Value: 'edit-form-sub'
  // }
];

export type ConditionalLogicalSymbolType =
  | ">"
  | ">="
  | "<"
  | "<="
  | "=="
  | "!=="
  | "like"
  | "notLike";
export const ConditionalLogicalSymbolTypeData: SelectItemDto[] = [
  {
    Text: "大于",
    Value: ">"
  },
  {
    Text: "小于",
    Value: "<"
  },
  {
    Text: "大于等于",
    Value: ">="
  },
  {
    Text: "小于等于",
    Value: "<="
  },
  {
    Text: "等于",
    Value: "=="
  },
  {
    Text: "不等于",
    Value: "!=="
  },
  { Text: "包含", Value: "like" },
  { Text: "不包含", Value: "notLike" }
];
/** 执行语句操作类型 */
export type ExecuteActionType =
  | "style"
  | "visible"
  | "required"
  | "readonly"
  | "disabled"
  | "encryption"
  | "fill"
  | "formula"
  | "changeCaption"
  | "changeValue";
export const ExecuteActionTypeData: SelectItemDto[] = [
  {
    Text: "样式",
    Value: "style"
  },
  {
    Text: "可见",
    Value: "visible"
  },
  {
    Text: "必填",
    Value: "required"
  },
  {
    Text: "只读",
    Value: "readonly"
  },
  {
    Text: "禁用",
    Value: "disabled"
  },
  {
    Text: "标签",
    Value: "changeCaption"
  },
  {
    Text: "赋值",
    Value: "changeValue"
  },
  // {
  //   Text: '权限',
  //   Value: 'encryption'
  // },
  {
    Text: "数据填充",
    Value: "fill"
  },
  {
    Text: "计算公式",
    Value: "formula"
  }
];
export type ExecuteObjectType = "query-page" | "edit-page";
export const ExecuteObjectTypeData: SelectItemDto[] = [
  {
    Text: "查询界面",
    Value: "query-page"
  },
  {
    Text: "编辑界面",
    Value: "edit-page"
  }
];
export const ControlStyleData: SelectItemDto[] = [
  {
    Text: "背景色",
    Value: "backgroundColor"
  },
  {
    Text: "字体颜色",
    Value: "color"
  },
  {
    Text: "字体粗细",
    Value: "fontWeight"
  },
  {
    Text: "字体大小",
    Value: "fontSize"
  },
  {
    Text: "边框颜色",
    Value: "borderColor"
  },
  {
    Text: "边框大小",
    Value: "borderWidth"
  }
];
export const FontWeightStyleData: SelectItemDto[] = [
  {
    Text: "默认",
    Value: "normal"
  },
  {
    Text: "加粗",
    Value: "bold"
  },
  {
    Text: "更粗",
    Value: "bolder"
  },
  {
    Text: "更细",
    Value: "lighter"
  }
];
export const recordStatusData: SelectItemDto[] = [
  {
    Text: "新建",
    Value: "new"
  },
  {
    Text: "复制",
    Value: "copy"
  },
  {
    Text: "删除",
    Value: "remove"
  },
  {
    Text: "子表新建",
    Value: "child-new"
  },
  {
    Text: "子表复制",
    Value: "child-copy"
  },
  {
    Text: "子表删除",
    Value: "child-remove"
  }
];
/** 触发器类型 */
export type TriggerType =
  | "EVT_GET_STYLE"
  | "EVT_SEARCHFORM_SEARCH_DATACOMPLETE"
  | "EVT_EDITFORM_CREATED"
  | "EVT_EDITFORM_AFTER_SCROLL"
  | "EVT_RECORDSET_AFTER_NEW"
  | "EVT_RECORDSET_AFTER_COPY"
  | "EVT_EDITFORM_AFTER_DELETE"
  | "EVT_RECORDSET_AFTER_FIELD_CHANGED"
  | "EVT_RECORDSET_AFTER_CHILD_NEW"
  | "EVT_RECORDSET_AFTER_CHILD_INSERT"
  | "EVT_RECORDSET_AFTER_CHILD_COPY"
  | "EVT_RECORDSET_AFTER_CHILD_DELETE"
  | "EVT_RECORDSET_CHILD_SCROLL";
export const TriggerTypeData: SelectItemDto[] = [
  {
    Text: "设置样式",
    Value: "EVT_EDITFORM_GET_STYLE"
  },
  {
    Text: "查询界面加载完成后",
    Value: "EVT_SEARCHFORM_SEARCH_DATACOMPLETE"
  },
  {
    Text: "编辑界面加载完成后",
    Value: "EVT_EDITFORM_CREATED"
  },
  {
    Text: "编辑界面记录游标滚动",
    Value: "EVT_EDITFORM_AFTER_SCROLL"
  },
  {
    Text: "新建记录后",
    Value: "EVT_RECORDSET_AFTER_NEW"
  },
  {
    Text: "复制记录后",
    Value: "EVT_RECORDSET_AFTER_COPY"
  },
  {
    Text: "查询界面删除记录后",
    Value: "EVT_SEARCHFORM_AFTER_DELETE"
  },
  {
    Text: "编辑界面删除记录后",
    Value: "EVT_EDITFORM_AFTER_DELETE"
  },
  {
    Text: "修改字段后",
    Value: "EVT_RECORDSET_AFTER_FIELD_CHANGED"
  },
  {
    Text: "新建子表记录后",
    Value: "EVT_RECORDSET_AFTER_CHILD_NEW"
  },
  {
    Text: "插入子表记录后",
    Value: "EVT_RECORDSET_AFTER_CHILD_INSERT"
  },
  {
    Text: "复制子表记录后",
    Value: "EVT_RECORDSET_AFTER_CHILD_COPY"
  },
  {
    Text: "删除子表记录后",
    Value: "EVT_RECORDSET_AFTER_CHILD_DELETE"
  },
  {
    Text: "编辑界面子表记录游标滚动",
    Value: "EVT_RECORDSET_CHILD_SCROLL"
  }
];
export type FormFieldType =
  | "string"
  | "boolean"
  | "number"
  | "date-picker"
  | "custom-field";

/** 条件响应器配置模型 */
export class ConditionsConfigDto {
  constructor(
    public condition_name: WithNil<string>,
    public config: WithNil<ConditionalResponderDto>
  ) {}
  static create(): ConditionsConfigDto {
    return new ConditionsConfigDto("None", null);
  }
}
export class ConditionalResponderDto {
  constructor(
    public ifElseList: IfElseConfigDto[],
    // 触发时机（待定）
    public triggerTime: string
  ) {}
  static create(): ConditionalResponderDto {
    return new ConditionalResponderDto([], "");
  }
}
export class IfElseConfigDto {
  constructor(
    // 显示名称
    public name: string,
    // 最外层条件联合类型：或 / 且
    public mode: WithNil<ConditionalJointType>,
    // 触发器
    public trigger: TriggerType[],
    // 触发字段
    public triggerFields: string[],
    public triggerFieldDatas: FieldTreeMultipleSelectDto[],
    // 判断条件分组列表
    public ifList: IfConditionsDto[],
    // 执行语句
    public matchedList: ExecuteConditionsDto[],
    public unmatchedList: ExecuteConditionsDto[]
  ) {}
  static create(): IfElseConfigDto {
    return new IfElseConfigDto(
      "判断条件",
      null,
      [],
      [],
      [],
      [IfConditionsDto.create()],
      [ExecuteConditionsDto.create()],
      []
    );
  }
}
/** if条件分组模型 */
export class IfGroupDto {
  constructor(
    public groupKey: string,
    // 分组名称
    public groupName: string,
    public level: string,
    // 条件联合类型：或 / 且
    public mode: WithNil<ConditionalJointType>,
    // 判断条件列表
    public ifList: IfConditionsDto[],
    // 子分组
    public children?: IfGroupDto[]
  ) {}
  static create(): IfGroupDto {
    return new IfGroupDto(uuid(8), "分组", "1", "||", [
      IfConditionsDto.create()
    ]);
  }
}
/** if条件配置模型 */
export class IfConditionsDto {
  constructor(
    public key: string,
    public index: string,
    // 条件联合类型：或 / 且
    public mode: WithNil<ConditionalJointType>,
    // 数据源
    // public dataSource: WithNil<ConditionalDataSourceType>,
    // 数据取值字段
    public dataField: WithNil<string>,
    // 逻辑符号：大于，小于，等于，大于等于，小于等于
    public logicalSymbol: WithNil<ConditionalLogicalSymbolType>,
    // 数据赋值
    public dataValue: WithNil<string>,
    // 子分组
    public children?: IfConditionsDto[]
  ) {}
  static create(): IfConditionsDto {
    return new IfConditionsDto(uuid(8), "1", null, "", null, "");
  }
}
/** 执行语句配置模型 */
export class ExecuteConditionsDto {
  constructor(
    public action: WithNil<ExecuteActionType>,
    // 操控对象
    // public controlObject: ExecuteObjectType[],
    // 操控取值字段
    public controlData: WithNil<string>,
    public controlType: WithNil<
      "module" | "mainT" | "childT" | "mainF" | "childF"
    >,
    // 操控字段属性
    public controlDataProps: WithNil<string>,
    // 操控属性
    public controlProps: WithNil<string>,
    // 操控内容
    public changeData: any,
    // 附加参数，部分属性特有
    public params: any // 样式特有：修改样式(字体颜色，背景色，字体加粗，大小) // public changeStyle?: WithNil<string>
  ) {}
  static create(): ExecuteConditionsDto {
    return new ExecuteConditionsDto(null, null, null, null, null, null, null);
  }
}
/** 复制粘贴剪切操作类型常量数据 */
export const MenuOpTypeMappedData: Record<MenuOpType, string> = {
  copy: "复制",
  paste: "粘贴",
  cut: "剪切",
  edit: "编辑",
  remove: "删除",
  withdraw: "取消"
};
/** CV数据属性模型 */
export class CVItemPropsNewDto {
  constructor(
    // CV数据，仅支持字段多选
    public checkedDatas: BaseInfoDto[],
    // 对象类型：文件夹、模块、字段集、字段、填链查
    public menuType:
      | "catalog"
      | "module"
      | "group"
      | "field"
      | "link"
      | "fill"
      | "query"
      | "permission"
      | "language",
    // 父级类型：业务字典、模块
    public type: "dictionaries" | "groups",
    // 操作类型
    public opType?: WithNil<MenuOpType>,
    // 附加数据：上层二级索引，用于判断两个CV对象是否处于同一个模块下
    public extraData?: number,
    // 是否处于多选状态
    public isMultiple?: boolean,
    // 记录账套索引
    public accountIndex?: number
  ) {}
  static create(): CVItemPropsNewDto {
    return new CVItemPropsNewDto([], "catalog", "groups");
  }
}
export class CardInfoDto {
  constructor(
    public type: WithNil<AccountCheckObjType>,
    public data: WithNil<BaseInfoDto>,
    public indexDto: {
      groupIndex: number;
      fieldIndex: number;
      curIndex: number;
    }
  ) {}
  static create(
    type: WithNil<AccountCheckObjType>,
    data: WithNil<BaseInfoDto>,
    indexDto: {
      groupIndex: number;
      fieldIndex: number;
      curIndex: number;
    }
  ): CardInfoDto {
    return new CardInfoDto(type, data, indexDto);
  }
}
// 面包屑路由模型
export class BreadCrumbRouteDto {
  constructor(
    public type: WithNil<AccountCheckObjType>,
    public data: WithNil<BaseInfoDto>
  ) {}
  static create(
    type: WithNil<AccountCheckObjType>,
    data: WithNil<BaseInfoDto>
  ): BreadCrumbRouteDto {
    return new BreadCrumbRouteDto(type, data);
  }
}
export interface DisplayInfoDto {
  item: BaseInfoDto;
  index: number;
  mode: "click" | "dbClick";
}
