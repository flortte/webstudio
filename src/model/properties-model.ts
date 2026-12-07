import {
  FormulaEditorType,
  ImageEditorType,
  ListContentEditorType
} from "#/form";
import { pick } from "lodash-es";
import { WithNil } from "./basic-model";
import { ConditionalResponderDto, ConditionsConfigDto } from "./account-model";
/** 标签位置类型：左对齐、顶部对齐 */
export type LabelPositionType = "lpLeft" | "lpTop";
/** 编辑模式类型：表格、细节 */
export type EditModeType =
  | "emDefault"
  | "emGridOnly"
  | "emDialogOnly"
  | "emAll";
/** 对齐方式类型：左对齐，右对齐，居中 */
export type AlignmentType = "taLeftJustify" | "taRightJustify" | "taCenter";
/** 显示于表格的类型：编辑界面显示、查询界面显示、子查询时显示、父查询时显示、预览时显示 */
export type ShowInGridType =
  | "sgEdit"
  | "sgSearch"
  | "sgChildSearch"
  | "sgParentSearch"
  | "sgPreview";
/** 数据排序类型：不排序、升序、降序 */
export type DataSortKindType = "fsNone" | "fsASC" | "fsDESC";
/** 数据计算方式类型：无、汇总、最小、最大、记录数、平均数 */
export type DataSummaryType =
  | "skNone"
  | "skSum"
  | "skMin"
  | "skMax"
  | "skCount"
  | "skAverage"
  | "skFootCalculation";
/** 数据特性类型：索引、不为空、不为零、不可重复、扩展自定义 */
export type DataAttributesType =
  | "faIndex"
  | "faNotNull"
  | "faNotZero"
  | "faDistinct"
  | "faCustomized";
/** 数据结构类型：字符串、整型、浮点型、布尔型、日期时间、备注型、图片型、二进制型、时间戳 */
export type BasicDataType =
  | "dtString"
  | "dtInteger"
  | "dtFloat"
  | "dtBoolean"
  | "dtDateTime"
  | "dtMemo"
  | "dtImage"
  | "dtBinary"
  | "dtTimeStamp"
  | "dtUrl";
/** 字段类型：实体字段、虚拟字段 */
export type DataType = "Physical" | "Temporary";
/** 加密权限类型：无、一般加密、特殊加密 */
export type EncryptionType = "etNone" | "etGeneral" | "etSecret";
/** 字段查询类型：无、一般、高级 */
export type FieldSearchType = "stNone" | "stGeneral" | "stAdvanced";
/** 操作特性 */
export type OpAttributesType =
  | "faManual"
  | "faDialog"
  | "faOverwrite"
  | "faWarning"
  | "faProgress";
/** 文字输入显示类型 */
export type charCaseType = "ecNormal" | "ecUpperCase" | "ecLowerCase";
/** 数据输入编辑类型 */
export type DataEditType =
  | "SpinEdit"
  | "CalcEdit"
  | "CurrencyEdit"
  | "TextEdit"
  | "MaskEdit"
  | "CheckBox"
  | "ComboBox"
  | "CheckComboBox"
  | "ButtonEdit"
  | "HyperLinkEdit"
  | "ChemicalEdit"
  | "DateEdit"
  | "TimeEdit"
  | "Memo"
  | "Mark"
  | "HTML"
  | "Image"
  | "Url";
/** 滚动条位置类型 */
export type ScrollBarsType =
  | "ssNone"
  | "ssHorizontal"
  | "ssVertical"
  | "ssBoth";
/** 下拉列表样式类型 */
export type DropDownListStyleType =
  | "lsEditList"
  | "lsEditFixedList"
  | "lsFixedList";
/** 链接类型 */
export type LinkType =
  | "Dictionary"
  | "Module"
  | "DataFill"
  | "DataLink"
  | "DataQuery";
/** 超链接类型 */
export type HyperLinkType = "hkHttp" | "hkMailTo" | "ckDate" | "ckDateTime";
/** 裁剪器类型 */
export type CutterType = "icNone" | "icStretch" | "icQuality";
/** 水印位置类型 */
export type MarkPositionType =
  | "mpNone"
  | "mpLeftTop"
  | "mpLeftBottom"
  | "mpRightTop"
  | "mpRightBottom"
  | "mpCenter";
/** 时间格式化类型 */
export type TimeFormatType = "tfHourMinSec" | "tfHourMin" | "tfHour";
/** 错误时填充类型 */
export type DataOnErrorType = "deNoChange" | "deToday" | "deNull";
/** 字段排序类型 */
export type FieldSortKindType =
  | "lsRecordASC"
  | "lsRecordDESC"
  | "lsFieldASC"
  | "lsFieldDESC";
/** 输出对象排序类型 */
export type OutPutSortKindType = "ASC" | "DESC";
/** 菜单操作类型 */
export type MenuOpType =
  | "copy"
  | "paste"
  | "cut"
  | "edit"
  | "remove"
  | "withdraw";
/** 账套校验大类总计类型 */
export type MajorCategoryType =
  | "dictionaries"
  | "space"
  | "permission"
  | "language";
/** 账套校验对象类别类型 */
export type AccountCheckObjType =
  | "all"
  | "dictionaries"
  | "dictionaries-field"
  | "catalog"
  | "module"
  | "group"
  | "field"
  | "fill"
  | "link"
  | "query"
  | "field-items"
  | "field-link"
  | "field-formula"
  | "field-editor"
  | "permission"
  | "language"
  | "design";
/** 账套校验错误等级类型 */
export type AccountCheckErrorType = "error" | "warning";

/** 基础属性模型 */
export class BasePropertiesDto {
  public edit?: GroupEditPropertiesDto | FieldEditPropertiesDto;
  public view?: GroupViewPropertiesDto | FieldViewPropertiesDto;
  public data?: DataPropertiesDto;
  public db?: DBPropertiesDto;
  public search?: GroupSearchPropertiesDto | FieldSearchPropertiesDto;
  public advanced?: AdvancedPropertiesDto;
  [prop: string]: any;
}

//#region 通用属性---开始区域
/** 图文模式thumbnails信息模型 */
export class ImageTextInfoDto {
  constructor(
    // 图片
    public photo_field: WithNil<string>,
    // 标题
    public title: WithNil<string>,
    // 说明
    public footer: WithNil<string>,
    // 条件
    public conditions: WithNil<string>,
    // SQL语句
    public sql: WithNil<string>
  ) {}
  static create(): ImageTextInfoDto {
    return new ImageTextInfoDto("", "", "", "", "");
  }
}
/** 图片预览snapshot信息模型 */
export class ImageInfoDto {
  constructor(
    // 图片
    public field_name: WithNil<string>,
    // 条件
    public conditions: WithNil<string>,
    // SQL语句
    public sql: WithNil<string>
  ) {}
  static create(): ImageInfoDto {
    return new ImageInfoDto("", "", "");
  }
}
/** 高级属性模型 */
export class AdvancedPropertiesDto {
  constructor(
    public thumbnails_class_name: ImageEditorType,
    public snapshot_class_name: ImageEditorType,
    public enable_history: boolean,
    public has_snapshot: boolean,
    public has_thumbnails: boolean,
    public lock_record: boolean,
    public boost_mode: boolean,
    public snapshot: ImageInfoDto,
    public thumbnails: ImageTextInfoDto,
    public conditions_config: ConditionsConfigDto
  ) {}
  static create(): AdvancedPropertiesDto {
    return new AdvancedPropertiesDto(
      "None",
      "None",
      false,
      false,
      false,
      true,
      false,
      ImageInfoDto.create(),
      ImageTextInfoDto.create(),
      ConditionsConfigDto.create()
    );
  }
}
/** 应用属性模型 */
export class BehaviorPropertiesDto {
  constructor(
    public archive: boolean,
    public attachment: boolean,
    public catalogue: boolean,
    public reminder: boolean,
    public tags: boolean,
    public module_tags: boolean
  ) {}
  static create(): BehaviorPropertiesDto {
    return new BehaviorPropertiesDto(false, true, false, true, false, false);
  }
}
/** 按钮属性模型 */
export class ButtonPropertiesDto {
  constructor(
    public caption: string,
    // 融合
    public embedded: boolean,
    // 快捷键
    public short_cut: Object,
    public visible: boolean,
    public languages: Record<string, string>
  ) {}
  static create(): ButtonPropertiesDto {
    return new ButtonPropertiesDto("", true, {}, true, {});
  }
}
//#endregion 通用属性---结束区域

//#region 字段集属性---开始区域
/** 编辑属性模型 */
export class GroupEditPropertiesDto {
  constructor(
    public columns: number,
    public preview_columns: number,
    public enabled: boolean,
    public visible: boolean,
    public read_only: boolean,
    public expanded: boolean,
    public group_index: number,
    public label_spacing: number,
    public label_position: LabelPositionType,
    public mode: EditModeType
  ) {}
  static create(): GroupEditPropertiesDto {
    return new GroupEditPropertiesDto(
      3,
      3,
      true,
      true,
      false,
      true,
      0,
      4,
      "lpLeft",
      "emDefault"
    );
  }
}
/** 字段集查看属性模型 */
export class GroupViewPropertiesDto {
  constructor(
    public auto_width: boolean,
    public height: number
  ) {}
  static create(): GroupViewPropertiesDto {
    return new GroupViewPropertiesDto(false, 0);
  }
}
/** 字段集查询属性模型 */
export class GroupSearchPropertiesDto {
  constructor(
    public searchable: boolean,
    public show_in_parent: boolean
  ) {}
  static create(): GroupSearchPropertiesDto {
    return new GroupSearchPropertiesDto(true, false);
  }
}
/** 字段集数据库属性模型 */
export class DBPropertiesDto {
  constructor(
    public encryption: EncryptionType,
    public table_name: string,
    public parent_table: WithNil<string>,
    public view_sql: WithNil<string>
  ) {}
  static create(): DBPropertiesDto {
    return new DBPropertiesDto("etNone", "Table", null, null);
  }
}
//#endregion 字段集属性---结束区域

//#region 字段属性---开始区域
/** 编辑属性模型 */
export class FieldEditPropertiesDto {
  constructor(
    public alignment: AlignmentType,
    public editor: DataEditType,
    public visible: boolean,
    public read_only: boolean,
    public enabled: boolean,
    public columns: number,
    /** 换行 */
    public new_line: boolean,
    /** 大小写 */
    public char_case?: charCaseType,
    public scroll_bars?: ScrollBarsType,
    public rows?: number,
    /** 密码保护 */
    public password_char?: string,
    public edit_format?: WithNil<string>,
    public drop_down_list_style?: DropDownListStyleType,
    public delimiter?: WithNil<string>,
    public link?: WithNil<FieldEditLinkDto>,
    public link_class_name?: WithNil<LinkType>,
    public object_name?: WithNil<string>,
    public kind?: WithNil<HyperLinkType>,
    public max_size?: number,
    public cutter?: CutterType,
    public file_name?: WithNil<string>,
    public mark_position?: MarkPositionType,
    public time_format?: TimeFormatType,
    public data_on_error?: DataOnErrorType,
    public decimal_places?: number,
    public display_format?: WithNil<string>,
    public precision?: number,
    public increment?: number,
    public large_increment?: number,
    public max_value?: number,
    public min_value?: number,
    public null_string?: WithNil<string>,
    public edit_mark?: WithNil<string>,
    public formats?: WithNil<string>,
    /** 暂存解析后的formats */
    public formatsList?: string[],
    public data_buttons?: WithNil<string>,
    public dataButtonsList?: string[],
    public items_class_name?: WithNil<ListContentEditorType>,
    public items?: WithNil<FieldEditItemsEditorDto>,
    public user_left_alignment_on_editing?: boolean,
    public auto_fill?: boolean,
    public use_ctrl_increment?: boolean,
    public use_display_format_when_editing?: boolean,
    public quick_close?: boolean,
    public scientific_format?: boolean,
    public use_thousand_separator?: boolean,
    public nullable?: boolean,
    public arrows_for_year?: boolean,
    public save_time?: boolean,
    public show_time?: boolean,
    public week_numbers?: boolean,
    public years_in_month_list?: boolean,
    public auto_correct_hours?: boolean,
    public circular?: boolean,
    public show_date?: boolean,
    public use24_hour_format?: boolean,
    public want_returns?: boolean,
    public want_tabs?: boolean,
    public word_wrap?: boolean,
    public proportional?: boolean,
    public show_focus_rect?: boolean,
    public stretch?: boolean
  ) {}
  static create(): FieldEditPropertiesDto {
    const dto = new FieldEditPropertiesDto(
      "taLeftJustify",
      "TextEdit",
      true,
      false,
      true,
      1,
      false
    );
    return pick(dto, [
      "alignment",
      "editor",
      "visible",
      "read_only",
      "enabled",
      "columns",
      "new_line"
    ]);
  }
  static createOtherUnnecessary(): FieldEditPropertiesDto {
    return new FieldEditPropertiesDto(
      "taLeftJustify",
      "TextEdit",
      true,
      false,
      true,
      1,
      false,
      "ecNormal",
      "ssNone",
      1,
      "#0",
      null,
      "lsEditList",
      ";",
      FieldEditLinkDto.create(),
      null,
      null,
      "hkHttp",
      0,
      "icNone",
      null,
      "mpNone",
      "tfHourMinSec",
      "deNoChange",
      2,
      null,
      15,
      1,
      10,
      0,
      0,
      null,
      null,
      "[mfPlainText, mfGraphic]",
      ["mfPlainText", "mfGraphic"],
      "[btnClear, btnToday]",
      ["btnClear", "btnToday"],
      "None",
      FieldEditItemsEditorDto.create(),
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
      true,
      true,
      true,
      false,
      true,
      true,
      false,
      false,
      true,
      true,
      false,
      true,
      true,
      true,
      false
    );
  }
}
/** 字段查看属性模型 */
export class FieldViewPropertiesDto {
  constructor(
    public alignment: AlignmentType,
    public fixed: boolean,
    public hint: WithNil<string>,
    /** ShowInGridType 显示于表格，是一个字符串数组转化成了字符串类型 */
    public show_in_grid: string,
    public sizing: boolean,
    public sort_kind: DataSortKindType,
    public summary: DataSummaryType,
    public width: number,
    public ShowInGridList?: string[],
    // view属性中summary = skFootCalculation时显示
    public foot_calculation_format?: WithNil<string>,
    public foot_calculation_prefix?: WithNil<string>,
    public foot_calculation_suffix?: WithNil<string>,
    public foot_calculation_formula?: WithNil<FormulaEditorDto>,
    public foot_calculation_formula_class_name?: WithNil<"None" | "CalcField">,
    public foot_calculation_formula_value?: WithNil<string>
  ) {}
  static create(): FieldViewPropertiesDto {
    return new FieldViewPropertiesDto(
      "taLeftJustify",
      false,
      null,
      "[sgEdit, sgSearch, sgChildSearch, sgParentSearch]",
      true,
      "fsNone",
      "skNone",
      80,
      ["sgEdit", "sgSearch", "sgChildSearch", "sgParentSearch"],
      null,
      null,
      null,
      FormulaEditorDto.create(),
      "None",
      null
    );
  }
}
export class FormulaEditorDto {
  constructor(
    public formula: WithNil<string>,
    public conditions?: WithNil<string>
  ) {}
  static create(): FormulaEditorDto {
    return new FormulaEditorDto(null);
  }
}
/** 字段编辑属性---链接对象类型 */
export class FieldEditLinkDto {
  constructor(
    public object_id: WithNil<string>,
    public object_name: WithNil<string>,
    public catalogue: boolean,
    public thumbnails: boolean
  ) {}
  static create(): FieldEditLinkDto {
    return new FieldEditLinkDto(null, null, false, false);
  }
}
/** 字段编辑属性---列表内容编辑器类型 */
export class FieldEditItemsEditorDto {
  constructor(
    /** 固定字符串 */
    public items: WithNil<string>,
    /** 字段 */
    public field_name: WithNil<string>,
    // 条件
    public conditions: WithNil<string>,
    /** 字段排序 */
    public sort_kind: WithNil<FieldSortKindType>,
    // SQL语句
    public sql: WithNil<string>
  ) {}
  static create(): FieldEditItemsEditorDto {
    return new FieldEditItemsEditorDto("", "", "", "lsFieldASC", "");
  }
}
/** 字段数据属性模型 */
export class DataPropertiesDto {
  constructor(
    public type: DataType,
    public scale: number,
    public size: number,
    /** DataAttributesType 是一个字符串数组转化成了字符串类型 */
    public attributes: string,
    public data_type: BasicDataType,
    public default_data: WithNil<string>,
    public field_name: string,
    public store_in_document: boolean,
    /** 用于暂存解析后的attributes */
    public attributesList: string[],
    public definition: WithNil<string>,
    public formula: WithNil<FormulaEditorDto>,
    public formula_class_name: WithNil<FormulaEditorType>,
    public formula_value?: WithNil<string>
  ) {}
  static create(): DataPropertiesDto {
    return new DataPropertiesDto(
      "Physical",
      2,
      50,
      "[]",
      "dtString",
      null,
      "Field",
      false,
      [],
      null,
      FormulaEditorDto.create(),
      "None"
    );
  }
}
/** 字段查询属性模型 */
export class FieldSearchPropertiesDto {
  constructor(
    public default_data: WithNil<string>,
    public search_type: FieldSearchType
  ) {}
  static create(): FieldSearchPropertiesDto {
    return new FieldSearchPropertiesDto(null, "stNone");
  }
}
export class FieldDataTypeDto {
  constructor(
    public name: string,
    public type: BasicDataType
  ) {}
  static create(name: string, type: BasicDataType): FieldDataTypeDto {
    return new FieldDataTypeDto(name, type);
  }
}
//#endregion 字段属性---结束区域
