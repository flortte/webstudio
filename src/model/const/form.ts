import { BasicFormItemDto } from "../account-model";
import { DesignerComponentType } from "../design-model";

export const EditorAtConditionOptions = [
  "%UserID%",
  "%UserName%",
  "%Date%",
  "其他"
];

export const CHINESE_REGEX = /[\u4e00-\u9fa5]/;
export const ENGLISH_REGEX = /[a-zA-Z]/;

export const SortKindList = [
  {
    name: "记录(升序)",
    value: "lsRecordASC"
  },
  {
    name: "记录(降序)",
    value: "lsRecordDESC"
  },
  {
    name: "字段(升序)",
    value: "lsFieldASC"
  },
  {
    name: "字段(降序)",
    value: "lsFieldDESC"
  }
];

export const ClassificationMapDatas: any = {
  Base: null,
  BehaviorProperties: "behavior",
  AdvancedProperties: "advanced",
  DBProperties: "db",
  EditProperties: "edit",
  ViewProperties: "view",
  SearchProperties: "search",
  DataProperties: "data",
  Button: "button",
  Embedded: "embedded",
  AppEditProperties: "app_edit",
  AppViewProperties: "app_view",
  ComponentProps: "componentProps"
};
export const SortKindMapDatas: any = {
  fsASC: "ASC",
  fsDESC: "DESC"
};
export const SummaryMapDatas: any = {
  skSum: "Sum",
  skMin: "Min",
  skMax: "Max",
  skCount: "Count",
  skAverage: "Average"
};
export const StringifyListMapDatas: any = {
  attributesList: "attributes",
  formatsList: "formats",
  dataButtonsList: "data_buttons",
  ShowInGridList: "show_in_grid"
};
const inheritAndNotOverrideDisabledFn = `return data.inherit_from_parent && !data.override`;

export const FieldEditPropertiesFormArray: BasicFormItemDto[][] = [
  [
    {
      /** 该配置所在数组下标应用于FieldInfo组件中监听修改配置，如需调整位置请注意一并修改对应下标 */
      name: "editor",
      label: "Editor",
      type: "select",
      placeholder: "Type",
      visible: true,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: [],
      options: []
    },
    {
      name: "columns",
      label: "Columns",
      type: "number-input",
      placeholder: "Columns",
      visible: true,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "rows",
      label: "Rows",
      type: "number-input",
      placeholder: "Rows",
      visible: true,
      visibleFn: `return ['Memo','Mark', 'HTML', 'Image', 'Url']
      .indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "alignment",
      label: "EditAlignment",
      type: "select",
      placeholder: "EditAlignment",
      visible: true,
      visibleFn: `return ['Mark', 'HTML', 'Image', 'Url'].indexOf(data.edit.editor) === -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["taLeftJustify", "taRightJustify", "taCenter"],
      options: []
    },
    {
      name: "scroll_bars",
      label: "ScrollBars",
      type: "select",
      placeholder: "ScrollBars",
      visible: true,
      visibleFn: `return data.edit.editor === 'Memo'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["ssNone", "ssHorizontal", "ssVertical", "ssBoth"],
      options: []
    },
    {
      name: "char_case",
      label: "CharCase",
      type: "select",
      placeholder: "CharCase",
      visible: true,
      visibleFn: `return ['TextEdit', 'MaskEdit', 'ComboBox', 'CheckComboBox', 'ButtonEdit', 'HyperLinkEdit']
      .indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["ecNormal", "ecUpperCase", "ecLowerCase"],
      options: []
    },
    {
      name: "password_char",
      label: "PasswordChar",
      type: "input",
      placeholder: "PasswordChar",
      visible: true,
      visibleFn: `return ['Memo', 'ChemicalEdit', 'CheckBox', 'Mark', 'HTML', 'Image', 'Url']
      .indexOf(data.edit.editor) === -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "edit_format",
      label: "EditFormat",
      type: "input",
      placeholder: "EditFormat",
      visible: true,
      visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "drop_down_list_style",
      label: "DropDownListStyle",
      type: "select",
      placeholder: "DropDownListStyle",
      visible: true,
      visibleFn: `return data.edit.editor === 'ComboBox'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["lsEditList", "lsEditFixedList", "lsFixedList"],
      options: []
    },
    {
      name: "delimiter",
      label: "Delimiter",
      type: "input",
      placeholder: "Delimiter",
      visible: true,
      visibleFn: `return data.edit.editor === 'CheckComboBox'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "link_class_name",
      label: "Link",
      type: "select",
      placeholder: "Link",
      visible: true,
      visibleFn: `return data.edit.editor === 'ButtonEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["Dictionary", "Module", "DataFill", "DataLink", "DataQuery"],
      options: []
    },
    {
      name: "kind",
      label: "Kind",
      type: "select",
      placeholder: "Kind",
      visible: true,
      visibleFn: `return data.edit.editor === 'HyperLinkEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["hkHttp", "hkMailTo"],
      options: []
    },
    {
      name: "kind",
      label: "Kind",
      type: "select",
      placeholder: "Kind",
      visible: true,
      visibleFn: `return data.edit.editor === 'DateEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["ckDate", "ckDateTime"],
      options: []
    },
    {
      name: "max_size",
      label: "MaxSize",
      type: "number-input",
      placeholder: "MaxSize",
      visible: true,
      visibleFn: `return data.edit.editor === 'Image'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "cutter",
      label: "Cutter",
      type: "select",
      placeholder: "Cutter",
      visible: true,
      visibleFn: `return data.edit.editor === 'Image'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["icNone", "icStretch", "icQuality"],
      options: []
    },
    {
      name: "file_name",
      label: "FileName",
      type: "select",
      placeholder: "FileName",
      visible: true,
      visibleFn: `return data.edit.editor === 'Image' || data.edit.editor === 'Url'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: []
    },
    {
      name: "mark_position",
      label: "MarkPosition",
      type: "select",
      placeholder: "MarkPosition",
      visible: true,
      visibleFn: `return data.edit.editor === 'Image'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: [
        "mpNone",
        "mpLeftTop",
        "mpLeftBottom",
        "mpRightTop",
        "mpRightBottom",
        "mpCenter"
      ],
      options: []
    },
    {
      name: "time_format",
      label: "TimeFormat",
      type: "select",
      placeholder: "TimeFormat",
      visible: true,
      visibleFn: `return data.edit.editor === 'TimeEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["tfHourMinSec", "tfHourMin", "tfHour"],
      options: []
    },
    {
      name: "data_on_error",
      label: "DataOnError",
      type: "select",
      placeholder: "DataOnError",
      visible: true,
      visibleFn: `return data.edit.editor === 'DateEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: ["deNoChange", "deToday", "deNull"],
      options: []
    },
    {
      name: "decimal_places",
      label: "DecimalPlaces",
      type: "number-input",
      placeholder: "DecimalPlaces",
      visible: true,
      visibleFn: `return data.edit.editor === 'CurrencyEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "display_format",
      label: "DisplayFormat",
      type: "input",
      placeholder: "DisplayFormat",
      visible: true,
      visibleFn: `return ['SpinEdit', 'CalcEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "precision",
      label: "Precision",
      type: "number-input",
      placeholder: "Precision",
      visible: true,
      visibleFn: `return data.edit.editor === 'CalcEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "increment",
      label: "Increment",
      type: "number-input",
      placeholder: "Increment",
      visible: true,
      visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "large_increment",
      label: "LargeIncrement",
      type: "number-input",
      placeholder: "LargeIncrement",
      visible: true,
      visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "max_value",
      label: "MaxValue",
      type: "number-input",
      placeholder: "MaxValue",
      visible: true,
      visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "min_value",
      label: "MinValue",
      type: "number-input",
      placeholder: "MinValue",
      visible: true,
      visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "null_string",
      label: "NullString",
      type: "input",
      placeholder: "NullString",
      visible: true,
      visibleFn: `return data.edit.editor === 'CurrencyEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "edit_mark",
      label: "EditMark",
      type: "input",
      placeholder: "EditMark",
      visible: true,
      visibleFn: `return data.edit.editor === 'MaskEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "items_class_name",
      label: "Items",
      type: "input-button",
      placeholder: "Items",
      visible: true,
      visibleFn: `return ['ComboBox', 'CheckComboBox'].indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "object_name",
      label: "ObjectName",
      type: "input-button",
      placeholder: "ObjectName",
      visible: true,
      visibleFn: `return data.edit.editor === 'ButtonEdit' && data.edit.link_class_name !== null && ['Module', 'Dictionary'].indexOf(data.edit.link_class_name) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn
    },
    {
      name: "object_name",
      label: "ObjectName",
      type: "select",
      placeholder: "ObjectName",
      visible: true,
      visibleFn: `return data.edit.editor === 'ButtonEdit' && data.edit.link_class_name !== null && ['Module', 'Dictionary'].indexOf(data.edit.link_class_name) === -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      data: null,
      options: []
    }
  ],
  [
    {
      name: "catalogue",
      label: "Catalogue",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.link_class_name === 'Module'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "thumbnails",
      label: "Thumbnails",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.link_class_name === 'Module'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    }
  ],
  [
    {
      name: "formatsList",
      label: "Formats",
      type: "checkbox-group",
      placeholder: "",
      visible: true,
      visibleFn: "return data.edit.editor === 'Mark'",
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true,
      fill: true,
      data: null,
      options: [
        {
          value: "mfPlainText",
          label: "mfPlainText"
        },
        {
          value: "mfGraphic",
          label: "mfGraphic"
        }
      ]
    }
  ],
  [
    {
      name: "dataButtonsList",
      label: "DateButtons",
      type: "checkbox-group",
      placeholder: "",
      visible: true,
      visibleFn: "return data.edit.editor === 'DateEdit'",
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: false,
      fill: true,
      data: null,
      options: [
        {
          value: "btnClear",
          label: "btnClear"
        },
        {
          value: "btnNow",
          label: "btnNow"
        },
        {
          value: "btnToday",
          label: "btnToday"
        }
      ]
    }
  ],
  [
    {
      name: "user_left_alignment_on_editing",
      label: "UserLeftAlignmentOnEditing",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return ['Memo', 'Mark', 'HTML', 'Image', 'Url', 'CheckBox']
      .indexOf(data.edit.editor) === -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "enabled",
      label: "Enabled",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "read_only",
      label: "ReadOnly",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "new_line",
      label: "NewLine",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "auto_fill",
      label: "AutoFill",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'ComboBox'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "use_ctrl_increment",
      label: "UseCtrlIncrement",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return ['SpinEdit', 'CurrencyEdit', 'TimeEdit'].indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "use_display_format_when_editing",
      label: "UseDisplayFormatWhenEditing",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return ['SpinEdit', 'CurrencyEdit', 'TimeEdit'].indexOf(data.edit.editor) !== -1`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "quick_close",
      label: "QuickClose",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'CalcEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "scientific_format",
      label: "ScientificFormat",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'CalcEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "use_thousand_separator",
      label: "UseThousandSeparator",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'CalcEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "nullable",
      label: "Nullable",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'CurrencyEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "arrows_for_year",
      label: "ArrowsForYear",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'DateEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "save_time",
      label: "SaveTime",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'DateEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "show_time",
      label: "ShowTime",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'DateEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "week_numbers",
      label: "WeekNumbers",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'DateEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "years_in_month_list",
      label: "YearsInMonthList",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'DateEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "auto_correct_hours",
      label: "AutoCorrectHours",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'TimeEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "circular",
      label: "Circular",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'TimeEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "show_date",
      label: "ShowDate",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'TimeEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "use24_hour_format",
      label: "Use24HourFormat",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'TimeEdit'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "want_returns",
      label: "WantReturns",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'Memo'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "want_tabs",
      label: "WantTabs",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'Memo'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "word_wrap",
      label: "WordWrap",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'Memo'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "proportional",
      label: "Proportional",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'Image'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "show_focus_rect",
      label: "ShowFocusRect",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'Image'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    },
    {
      name: "stretch",
      label: "Stretch",
      type: "checkbox",
      placeholder: "",
      visible: true,
      visibleFn: `return data.edit.editor === 'Image'`,
      required: false,
      disabled: false,
      disabledFn: inheritAndNotOverrideDisabledFn,
      hideLabel: true
    }
  ]
];
export const ProjectInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false
      },
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false
      }
    ],
    [
      {
        name: "save_mode",
        label: "SaveMode",
        type: "select",
        placeholder: "SaveMode",
        visible: true,
        required: false,
        disabled: false,
        data: null,
        options: [
          {
            value: "save",
            label: "保存"
          },
          {
            value: "download",
            label: "下载"
          }
        ]
      },
      {
        name: "save_url",
        label: "SaveUrl",
        type: "input",
        placeholder: "SaveUrl",
        visible: true,
        visibleFn: `return data.save_mode === 'save'`,
        required: false,
        disabled: false
      }
    ],
    [
      {
        name: "enable_trigger",
        label: "EnableTrigger",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        fill: false,
        hideLabel: true
      },
      {
        name: "description",
        label: "Description",
        type: "textarea",
        placeholder: "Description",
        visible: true,
        required: false,
        disabled: false,
        hideLabel: true,
        fill: true
      }
    ]
  ]
};
export const CatalogInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "disabled",
        label: "Disabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      }
    ]
  ]
};
export const ModuleInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "table_name",
        label: "TableName",
        type: "input",
        placeholder: "TableName",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "encryption",
        label: "Encryption",
        type: "select",
        placeholder: "Encryption",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["etNone", "etGeneral", "etSecret"],
        options: null
      }
    ],
    [
      {
        name: "title_field",
        label: "TitleField",
        type: "select",
        placeholder: "TitleField",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: null,
        options: [],
        fill: false
      }
    ],
    [
      {
        name: "disabled",
        label: "Disabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "advance_search",
        label: "AdvanceSearch",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "user_define",
        label: "UserDefine",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      }
    ]
  ],
  // AppViewProperties: [
  //   [
  //     // {
  //     //   name: 'title_field',
  //     //   label: 'TitleField',
  //     //   type: 'select',
  //     //   placeholder: 'TitleField',
  //     //   visible: true,
  //     //   required: false,
  //     //   disabled: false,
  //     //   disabledFn: inheritAndNotOverrideDisabledFn,
  //     //   data: null,
  //     //   options: [],
  //     //   fill: false
  //     // },
  //     {
  //       name: 'visible',
  //       label: 'Visible',
  //       type: 'checkbox',
  //       placeholder: '',
  //       visible: true,
  //       required: false,
  //       disabled: false,
  //       disabledFn: inheritAndNotOverrideDisabledFn,
  //       fill: false
  //     }
  //   ]
  // ],
  BehaviorProperties: [
    [
      {
        name: "archive",
        label: "Archive",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "attachment",
        label: "Attachment",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "catalogue",
        label: "Catalogue",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "reminder",
        label: "Reminder",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "tags",
        label: "Tags",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "module_tags",
        label: "ModuleTags",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      }
    ]
  ],
  AdvancedProperties: [
    [
      {
        name: "advanced.thumbnails_class_name",
        label: "Thumbnails",
        type: "button",
        placeholder: "Thumbnails",
        visible: true,
        required: false,
        disabled: false,
        hideLabel: true,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "advanced.snapshot_class_name",
        label: "Snapshot",
        type: "button",
        placeholder: "Snapshot",
        visible: false,
        required: false,
        disabled: false,
        hideLabel: true,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "advanced.conditions_config.condition_name",
        label: "config",
        type: "button",
        placeholder: "config",
        visible: true,
        required: false,
        disabled: false,
        hideLabel: true,
        disabledFn: inheritAndNotOverrideDisabledFn,
        customSpan: "16"
      }
    ],
    [
      {
        name: "lock_record",
        label: "LockRecord",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "enable_history",
        label: "EnableHistory",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "boost_mode",
        label: "BoostMode",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      }
    ]
  ],
  ViewSQL: [
    [
      {
        name: "view_sql",
        label: "ViewSQL",
        type: "textarea",
        placeholder: "ViewSQL",
        visible: true,
        required: false,
        disabled: false,
        hideLabel: true,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: true
      }
    ]
  ]
};
export const GroupInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "disabled",
        label: "Disabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        customSpan: "12"
        // hideLabel: true
      },
      {
        name: "is_table",
        label: "IsTable",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`,
        fill: false,
        customSpan: "12"

        // hideLabel: true
      }
    ]
  ],
  DBProperties: [
    [
      {
        name: "table_name",
        label: "TableName",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`,
        fill: true
      }
    ],
    [
      {
        name: "parent_table",
        label: "ParentTable",
        type: "select",
        placeholder: "ParentTable",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: null,
        options: [],
        fill: false
      },
      {
        name: "encryption",
        label: "Encryption",
        type: "select",
        placeholder: "Encryption",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["etNone", "etGeneral"],
        options: null
      }
    ],
    [
      {
        name: "view_sql",
        label: "ViewSQL",
        type: "textarea",
        placeholder: "ViewSQL",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: true
      }
    ]
  ],
  EditProperties: [
    [
      {
        name: "visible",
        label: "Visible",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "enabled",
        label: "Enabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "read_only",
        label: "ReadOnly",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "expanded",
        label: "Expanded",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      }
    ],
    [
      {
        name: "columns",
        label: "Columns",
        type: "number-input",
        placeholder: "Columns",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "preview_columns",
        label: "PreviewColumns",
        type: "number-input",
        placeholder: "PreviewColumns",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "group_index",
        label: "GroupIndex",
        type: "number-input",
        placeholder: "GroupIndex",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "mode",
        label: "Mode",
        type: "select",
        placeholder: "Mode",
        visible: true,
        visibleFn: "return data.is_table",
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["emDefault", "emGridOnly", "emDialogOnly", "emAll"],
        options: null,
        fill: false
      },
      {
        name: "label_position",
        label: "LabelPosition",
        type: "select",
        placeholder: "LabelPosition",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["lpLeft", "lpTop"],
        options: null
      },
      {
        name: "label_spacing",
        label: "LabelSpacing",
        type: "number-input",
        placeholder: "LabelSpacing",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ]
  ],
  ViewProperties: [
    [
      {
        name: "auto_width",
        label: "AutoWidth",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false
      },
      {
        name: "height",
        label: "Height",
        type: "number-input",
        placeholder: "Height",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ]
  ],
  SearchProperties: [
    [
      {
        name: "searchable",
        label: "Searchable",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "show_in_parent",
        label: "ShowInParent",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      }
    ]
  ],
  AdvancedProperties: [
    [
      {
        name: "advanced.thumbnails_class_name",
        label: "",
        type: "button",
        placeholder: "Thumbnails",
        visible: false,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "advanced.snapshot_class_name",
        label: "Snapshot",
        type: "button",
        placeholder: "Snapshot",
        visible: true,
        required: false,
        disabled: false,
        hideLabel: true,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
      // {
      //   name: 'advanced.conditions_config.condition_name',
      //   label: '',
      //   type: 'button',
      //   placeholder: 'config',
      //   visible: true,
      //   required: false,
      //   disabled: false,
      //   disabledFn: inheritAndNotOverrideDisabledFn
      // }
    ]
  ]
};
export const FieldInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "disabled",
        label: "Disabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        // hideLabel: true,
        customSpan: "8"
      }
    ]
  ],
  DataProperties: [
    [
      {
        name: "type",
        label: "Type",
        type: "select",
        placeholder: "Type",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`,
        data: ["Physical", "Temporary"],
        options: null
      },
      {
        name: "field_name",
        label: "FieldName",
        type: "input",
        placeholder: "FieldName",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "data_type",
        label: "DataType",
        type: "select",
        placeholder: "DataType",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`,
        data: [
          "dtString",
          "dtInteger",
          "dtFloat",
          "dtBoolean",
          "dtDateTime",
          "dtMemo",
          "dtImage",
          "dtUrl",
          "dtBinary",
          "dtTimeStamp"
        ],
        options: null
      }
    ],
    [
      {
        name: "attributesList",
        label: "Attributes",
        type: "checkbox-group",
        placeholder: "",
        visible: true,
        visibleFn: "return data.data.type === 'Physical'",
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: true,
        data: null,
        options: [
          {
            value: "faIndex",
            label: "faIndex"
          },
          {
            value: "faNotNull",
            label: "faNotNull"
          },
          {
            value: "faNotZero",
            label: "faNotZero"
          },
          {
            value: "faDistinct",
            label: "faDistinct"
          },
          {
            value: "faCustomized",
            label: "faCustomized"
          }
        ]
      }
    ],
    [
      {
        name: "scale",
        label: "Scale",
        type: "number-input",
        placeholder: "Scale",
        visible: true,
        visibleFn: "return data.data.data_type === 'dtFloat'",
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "size",
        label: "Size",
        type: "number-input",
        placeholder: "Size",
        visible: true,
        visibleFn: `return ['dtBinary', 'dtString', 'dtTimeStamp'].indexOf(
          data.data.data_type
        ) > -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "store_in_document",
        label: "StoreInDocument",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.data.data_type === 'dtImage' &&
        data.data.type === 'Physical'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        /** 该配置所在数组下标应用于FieldInfo组件中监听修改配置，如需调整位置请注意一并修改对应下标 */
        name: "default_data",
        label: "DefaultData",
        type: "auto-complete",
        placeholder: "DefaultData",
        visible: true,
        visibleFn: `return ['dtMemo', 'dtImage', 'dtUrl'].indexOf(data.data.data_type) === -1 &&
        data.data.type === 'Physical'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        options: [
          {
            value: "%UserName%",
            label: "%UserName%"
          },
          {
            value: "%Department%",
            label: "%Department%"
          }
        ],
        filterOption:
          "if(data !== null){const tempValue = typeof data === 'boolean' ? data + '' : data; const res = option.value.toUpperCase().indexOf(tempValue.toUpperCase()) !== -1;return tempValue !== '' ? res : true;}else return false"
      },
      {
        name: "formula_value",
        label: "Formula",
        type: "input-button",
        placeholder: "Formula",
        visible: true,
        visibleFn: `return ['dtMemo', 'dtImage','dtUrl'].indexOf(data.data.data_type) === -1 &&
        data.data.type === 'Physical'`,
        required: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        disabled: false,
        fill: false
      },
      {
        name: "definition",
        label: "Definition",
        type: "input-button",
        placeholder: "Definition",
        visible: true,
        visibleFn: `return data.data.type === 'Temporary'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false
      }
    ],
    [
      {
        name: "user_defined_controller",
        label: "UserDefinedController",
        type: "select",
        placeholder: "UserDefinedController",
        visible: true,
        visibleFn: `return option.moduleInfo.groups[option.info.parentIndex]?.is_table`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: null,
        options: [],
        customSpan: "8"
      }
    ]
  ],
  ViewProperties: [
    [
      {
        name: "ShowInGridList",
        label: "ShowInGrid",
        type: "checkbox-group",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: true,
        data: null,
        options: [
          {
            value: "sgEdit",
            label: "sgEdit"
          },
          {
            value: "sgSearch",
            label: "sgSearch"
          },
          {
            value: "sgChildSearch",
            label: "sgChildSearch"
          },
          {
            value: "sgParentSearch",
            label: "sgParentSearch"
          },
          {
            value: "sgPreview",
            label: "sgPreview"
          }
        ]
      }
    ],
    [
      {
        name: "sizing",
        label: "Sizing",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      },
      {
        name: "fixed",
        label: "Fixed",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      }
    ],
    [
      {
        name: "alignment",
        label: "TableAlignment",
        type: "select",
        placeholder: "TableAlignment",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["taLeftJustify", "taRightJustify", "taCenter"],
        options: []
      },
      {
        name: "summary",
        label: "Summary",
        type: "select",
        placeholder: "Summary",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: [
          "skNone",
          "skSum",
          "skMin",
          "skMax",
          "skCount",
          "skAverage",
          "skFootCalculation"
        ],
        options: []
      },
      {
        name: "foot_calculation_format",
        label: "footCalculationFormat",
        type: "input",
        placeholder: "footCalculationFormat",
        visible: true,
        visibleFn: `return data.view.summary === 'skFootCalculation'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "foot_calculation_prefix",
        label: "footCalculationPrefix",
        type: "input",
        placeholder: "footCalculationPrefix",
        visible: true,
        visibleFn: `return data.view.summary === 'skFootCalculation'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "foot_calculation_suffix",
        label: "footCalculationSuffix",
        type: "input",
        placeholder: "footCalculationSuffix",
        visible: true,
        visibleFn: `return data.view.summary === 'skFootCalculation'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "foot_calculation_formula_value",
        label: "footCalculationFormula",
        type: "input-button",
        placeholder: "footCalculationFormula",
        visible: true,
        visibleFn: `return data.view.summary === 'skFootCalculation'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "sort_kind",
        label: "SortKind",
        type: "select",
        placeholder: "SortKind",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: null,
        options: [
          {
            value: "fsNone",
            label: "None"
          },
          {
            value: "fsASC",
            label: "ASC"
          },
          {
            value: "fsDESC",
            label: "DESC"
          }
        ]
      }
    ],
    [
      {
        name: "width",
        label: "Width",
        type: "number-input",
        placeholder: "Width",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        customSpan: "8"
      },
      {
        name: "hint",
        label: "Hint",
        type: "input",
        placeholder: "Hint",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        customSpan: "8"
      }
    ]
  ],
  EditProperties: FieldEditPropertiesFormArray,
  SearchProperties: [
    [
      {
        name: "search_type",
        label: "SearchType",
        type: "select",
        placeholder: "SearchType",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["stNone", "stGeneral", "stAdvanced"],
        options: []
      },
      {
        /** 该配置所在数组下标应用于FieldInfo组件中监听修改配置，如需调整位置请注意一并修改对应下标 */
        name: "default_data",
        label: "DefaultData",
        type: "auto-complete",
        placeholder: "DefaultData",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: `return (data.inherit_from_parent && !data.override) || data.search.search_type === 'stNone' || data.search.search_type === 'stGeneral'`,
        options: [
          {
            value: "%UserName%",
            label: "%UserName%"
          },
          {
            value: "%Department%",
            label: "%Department%"
          }
        ],
        filterOption:
          "if(data){const tempValue = typeof data === 'boolean' ? data + '' : data; const res = option.value.toUpperCase().indexOf(tempValue.toUpperCase()) !== -1;return tempValue !== '' ? res : true;}else return false"
      }
    ]
  ]
  // AppViewProperties: [
  //   [
  //     {
  //       name: 'ShowInGridList',
  //       label: 'ShowInGrid',
  //       type: 'checkbox-group',
  //       placeholder: '',
  //       visible: true,
  //       required: false,
  //       disabled: false,
  //       disabledFn: inheritAndNotOverrideDisabledFn,
  //       fill: true,
  //       data: null,
  //       options: [
  //         {
  //           value: 'sgSearch',
  //           label: 'sgSearch'
  //         },
  //         {
  //           value: 'sgEdit',
  //           label: 'sgEdit'
  //         }
  //       ]
  //     }
  //   ],
  //   [
  //     {
  //       name: 'summary',
  //       label: 'Summary',
  //       type: 'select',
  //       placeholder: 'Summary',
  //       visible: true,
  //       visibleFn: `return option.mode === 'design-view'`,
  //       required: false,
  //       disabled: false,
  //       disabledFn: inheritAndNotOverrideDisabledFn,
  //       data: ['skNone', 'skSum', 'skMin', 'skMax', 'skCount', 'skAverage'],
  //       options: []
  //     }
  //   ],
  //   [
  //     {
  //       name: 'sizing',
  //       label: 'Sizing',
  //       type: 'checkbox',
  //       placeholder: '',
  //       visible: true,
  //       visibleFn: `return option.mode === 'design-edit'`,
  //       required: false,
  //       disabled: false,
  //       disabledFn: inheritAndNotOverrideDisabledFn,
  //       fill: false,
  //       hideLabel: true
  //     },
  //     {
  //       name: 'fixed',
  //       label: 'Fixed',
  //       type: 'checkbox',
  //       placeholder: '',
  //       visible: true,
  //       visibleFn: `return option.mode === 'design-edit'`,
  //       required: false,
  //       disabled: false,
  //       disabledFn: inheritAndNotOverrideDisabledFn,
  //       fill: false,
  //       hideLabel: true
  //     }
  //   ]
  // ]
};
export const FillInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "disabled",
        label: "Disabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false
        // hideLabel: true,
      }
    ],
    [
      {
        name: "params",
        label: "Params",
        type: "button",
        placeholder: "",
        buttonText: "None",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "properties_class_name",
        label: "Properties",
        type: "button",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ]
  ],

  Attributes: [
    [
      {
        name: "attributesList",
        label: "Attributes",
        type: "checkbox-group",
        placeholder: "",
        visible: true,
        expand: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: true,
        hideLabel: true,
        data: null,
        options: [
          {
            value: "faManual",
            label: "faManual"
          },
          {
            value: "faDialog",
            label: "faDialog"
          },
          {
            value: "faOverwrite",
            label: "faOverwrite"
          },
          {
            value: "faWarning",
            label: "faWarning"
          },
          {
            value: "faProgress",
            label: "faProgress"
          }
        ]
      }
    ]
  ],
  Button: [
    [
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "visible",
        label: "Visible",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "embedded",
        label: "Embedded",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      }
    ]
  ]
};
export const LinkInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "disabled",
        label: "Disabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false
        // hideLabel: true,
      }
    ],
    [
      {
        name: "properties_class_name",
        label: "Properties",
        type: "button",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ]
  ],
  Button: [
    [
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "visible",
        label: "Visible",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "embedded",
        label: "Embedded",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      }
    ]
  ]
};
export const QueryInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "disabled",
        label: "Disabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false
        // hideLabel: true,
      }
    ],
    [
      {
        name: "params",
        label: "Params",
        type: "button",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "properties_class_name",
        label: "Properties",
        type: "button",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ]
  ],
  Button: [
    [
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "visible",
        label: "Visible",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "embedded",
        label: "Embedded",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      }
    ]
  ],
  Embedded: [
    [
      {
        name: "group_index",
        label: "GroupIndex",
        type: "number-input",
        placeholder: "GroupIndex",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "height",
        label: "Height",
        type: "number-input",
        placeholder: "Height",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "search_form",
        label: "SearchForm",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "editor_form",
        label: "EditorForm",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      }
    ]
  ]
};
export const FillParamsInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false
      },
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "data_type",
        label: "DataType",
        type: "select",
        placeholder: "DataType",
        visible: true,
        required: false,
        disabled: false,
        data: ["dtString", "dtInteger", "dtFloat", "dtBoolean", "dtDateTime"],
        options: null
      },
      {
        /** 该配置所在数组下标应用于FieldEditor组件中监听修改配置，如需调整位置请注意一并修改对应下标 */
        name: "default_data",
        label: "DefaultData",
        type: "auto-complete",
        placeholder: "DefaultData",
        visible: true,
        required: false,
        disabled: false,
        options: [
          {
            value: "%UserName%",
            label: "%UserName%"
          },
          {
            value: "%Department%",
            label: "%Department%"
          }
        ],
        filterOption:
          "if(data){const tempValue = typeof data === 'boolean' ? data + '' : data; const res = option.value.toUpperCase().indexOf(tempValue.toUpperCase()) !== -1;return tempValue !== '' ? res : true;}else return false"
      }
    ]
  ],
  EditProperties: [
    [
      {
        /** 该配置所在数组下标应用于FieldInfo组件中监听修改配置，如需调整位置请注意一并修改对应下标 */
        name: "editor",
        label: "Editor",
        type: "select",
        placeholder: "Type",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: [],
        options: []
      },
      {
        name: "char_case",
        label: "CharCase",
        type: "select",
        placeholder: "CharCase",
        visible: true,
        visibleFn: `return ['TextEdit', 'MaskEdit', 'ComboBox', 'ButtonEdit']
        .indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["ecNormal", "ecUpperCase", "ecLowerCase"],
        options: []
      },
      {
        name: "password_char",
        label: "PasswordChar",
        type: "input",
        placeholder: "PasswordChar",
        visible: true,
        visibleFn: `return ['CheckBox'].indexOf(data.edit.editor) === -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "edit_mark",
        label: "EditMark",
        type: "input",
        placeholder: "EditMark",
        visible: true,
        visibleFn: `return data.edit.editor === 'MaskEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "drop_down_list_style",
        label: "DropDownListStyle",
        type: "select",
        placeholder: "DropDownListStyle",
        visible: true,
        visibleFn: `return data.edit.editor === 'ComboBox'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["lsEditList", "lsEditFixedList", "lsFixedList"],
        options: []
      },
      {
        name: "items_class_name",
        label: "Items",
        type: "input-button",
        placeholder: "Items",
        visible: true,
        visibleFn: `return ['ComboBox'].indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "link_class_name",
        label: "Link",
        type: "select",
        placeholder: "Link",
        visible: true,
        visibleFn: `return data.edit.editor === 'ButtonEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["Dictionary", "Module"],
        options: []
      },
      {
        name: "object_name",
        label: "ObjectName",
        type: "input-button",
        placeholder: "ObjectName",
        visible: true,
        visibleFn: `return data.edit.editor === 'ButtonEdit' && data.edit.link_class_name !== null && ['Module', 'Dictionary'].indexOf(data.edit.link_class_name) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "data_on_error",
        label: "DataOnError",
        type: "select",
        placeholder: "DataOnError",
        visible: true,
        visibleFn: `return data.edit.editor === 'DateEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["deNoChange", "deToday", "deNull"],
        options: []
      },
      {
        name: "decimal_places",
        label: "DecimalPlaces",
        type: "number-input",
        placeholder: "DecimalPlaces",
        visible: true,
        visibleFn: `return data.edit.editor === 'CurrencyEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "display_format",
        label: "DisplayFormat",
        type: "input",
        placeholder: "DisplayFormat",
        visible: true,
        visibleFn: `return ['SpinEdit', 'CalcEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "edit_format",
        label: "EditFormat",
        type: "input",
        placeholder: "EditFormat",
        visible: true,
        visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "increment",
        label: "Increment",
        type: "number-input",
        placeholder: "Increment",
        visible: true,
        visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "large_increment",
        label: "LargeIncrement",
        type: "number-input",
        placeholder: "LargeIncrement",
        visible: true,
        visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "max_value",
        label: "MaxValue",
        type: "number-input",
        placeholder: "MaxValue",
        visible: true,
        visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "min_value",
        label: "MinValue",
        type: "number-input",
        placeholder: "MinValue",
        visible: true,
        visibleFn: `return ['SpinEdit', 'CurrencyEdit'].indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "null_string",
        label: "NullString",
        type: "input",
        placeholder: "NullString",
        visible: true,
        visibleFn: `return data.edit.editor === 'CurrencyEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "precision",
        label: "Precision",
        type: "number-input",
        placeholder: "Precision",
        visible: true,
        visibleFn: `return data.edit.editor === 'CalcEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "kind",
        label: "Kind",
        type: "select",
        placeholder: "Kind",
        visible: true,
        visibleFn: `return data.edit.editor === 'DateEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["ckDate", "ckDateTime"],
        options: []
      },
      {
        name: "time_format",
        label: "TimeFormat",
        type: "select",
        placeholder: "TimeFormat",
        visible: true,
        visibleFn: `return data.edit.editor === 'TimeEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["tfHourMinSec", "tfHourMin", "tfHour"],
        options: []
      }
    ],
    [
      {
        name: "dataButtonsList",
        label: "DateButtons",
        type: "checkbox-group",
        placeholder: "",
        visible: true,
        visibleFn: "return data.edit.editor === 'DateEdit'",
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: false,
        fill: true,
        data: null,
        options: [
          {
            value: "btnClear",
            label: "btnClear"
          },
          {
            value: "btnNow",
            label: "btnNow"
          },
          {
            value: "btnToday",
            label: "btnToday"
          }
        ]
      }
    ],
    [
      {
        name: "visible",
        label: "Visible",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "enabled",
        label: "Enabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "read_only",
        label: "ReadOnly",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "new_line",
        label: "NewLine",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor !== 'CheckBox'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "auto_fill",
        label: "AutoFill",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'ComboBox'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "use_ctrl_increment",
        label: "UseCtrlIncrement",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return ['SpinEdit', 'CurrencyEdit', 'TimeEdit'].indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "use_display_format_when_editing",
        label: "UseDisplayFormatWhenEditing",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return ['SpinEdit', 'CurrencyEdit', 'TimeEdit'].indexOf(data.edit.editor) !== -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "quick_close",
        label: "QuickClose",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'CalcEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "scientific_format",
        label: "ScientificFormat",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'CalcEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "use_thousand_separator",
        label: "UseThousandSeparator",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'CalcEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "nullable",
        label: "Nullable",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'CurrencyEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "arrows_for_year",
        label: "ArrowsForYear",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'DateEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "save_time",
        label: "SaveTime",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'DateEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "show_time",
        label: "ShowTime",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'DateEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "week_numbers",
        label: "WeekNumbers",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'DateEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "years_in_month_list",
        label: "YearsInMonthList",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'DateEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "auto_correct_hours",
        label: "AutoCorrectHours",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'TimeEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "circular",
        label: "Circular",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'TimeEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "show_date",
        label: "ShowDate",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'TimeEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      },
      {
        name: "use24_hour_format",
        label: "Use24HourFormat",
        type: "checkbox",
        placeholder: "",
        visible: true,
        visibleFn: `return data.edit.editor === 'TimeEdit'`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        hideLabel: true
      }
    ]
  ]
};
export const DictionariesInfoDtoFormArray: Record<
  string,
  BasicFormItemDto[][]
> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "table_name",
        label: "TableName",
        type: "input",
        placeholder: "TableName",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "disabled",
        label: "Disabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        customSpan: "12"
        // hideLabel: true
      }
    ]
  ],
  EditProperties: [
    [
      {
        name: "columns",
        label: "Columns",
        type: "number-input",
        placeholder: "Columns",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        name: "label_position",
        label: "LabelPosition",
        type: "select",
        placeholder: "LabelPosition",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["lpLeft", "lpTop"],
        options: null
      },
      {
        name: "label_spacing",
        label: "LabelSpacing",
        type: "number-input",
        placeholder: "LabelSpacing",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ]
  ]
};
export const DictionariesFieldInfoFormArray: Record<
  string,
  BasicFormItemDto[][]
> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "disabled",
        label: "Disabled",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        // hideLabel: true,
        customSpan: "8"
      }
    ]
  ],
  DataProperties: [
    [
      {
        name: "field_name",
        label: "FieldName",
        type: "input",
        placeholder: "FieldName",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "data_type",
        label: "DataType",
        type: "select",
        placeholder: "DataType",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`,
        data: [
          "dtString",
          "dtInteger",
          "dtFloat",
          "dtBoolean",
          "dtDateTime",
          "dtMemo",
          "dtImage",
          "dtUrl",
          "dtBinary",
          "dtTimeStamp"
        ],
        options: null
      },
      {
        name: "size",
        label: "Size",
        type: "number-input",
        placeholder: "Size",
        visible: true,
        visibleFn: `return ['dtBinary', 'dtString', 'dtTimeStamp'].indexOf(
          data.data.data_type
        ) > -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ],
    [
      {
        name: "scale",
        label: "Scale",
        type: "number-input",
        placeholder: "Scale",
        visible: true,
        visibleFn: "return data.data.data_type === 'dtFloat'",
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      },
      {
        /** 该配置所在数组下标应用于FieldInfo组件中监听修改配置，如需调整位置请注意一并修改对应下标 */
        name: "default_data",
        label: "DefaultData",
        type: "auto-complete",
        placeholder: "DefaultData",
        visible: true,
        visibleFn: `return ['dtMemo', 'dtImage', 'dtUrl'].indexOf(data.data.data_type) === -1`,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        customSpan: "8",
        options: [
          {
            value: "%UserName%",
            label: "%UserName%"
          },
          {
            value: "%Department%",
            label: "%Department%"
          }
        ],
        filterOption:
          "if(data){const tempValue = typeof data === 'boolean' ? data + '' : data; const res = option.value.toUpperCase().indexOf(tempValue.toUpperCase()) !== -1;return tempValue !== '' ? res : true;}else return false"
      }
    ],
    [
      {
        name: "attributesList",
        label: "Attributes",
        type: "checkbox-group",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: true,
        data: null,
        options: [
          {
            value: "faIndex",
            label: "faIndex"
          },
          {
            value: "faNotNull",
            label: "faNotNull"
          },
          {
            value: "faNotZero",
            label: "faNotZero"
          },
          {
            value: "faDistinct",
            label: "faDistinct"
          },
          {
            value: "faCustomized",
            label: "faCustomized"
          }
        ]
      }
    ]
  ],
  ViewProperties: [
    [
      {
        name: "show_in_grid",
        label: "ShowInGrid",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: true,
        hideLabel: true
      },
      {
        name: "sizing",
        label: "Sizing",
        type: "checkbox",
        placeholder: "",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        fill: false,
        hideLabel: true
      }
    ],
    [
      {
        name: "alignment",
        label: "TableAlignment",
        type: "select",
        placeholder: "TableAlignment",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn,
        data: ["taLeftJustify", "taRightJustify", "taCenter"],
        options: []
      },
      {
        name: "width",
        label: "Width",
        type: "number-input",
        placeholder: "Width",
        visible: true,
        required: false,
        disabled: false,
        disabledFn: inheritAndNotOverrideDisabledFn
      }
    ]
  ],
  EditProperties: FieldEditPropertiesFormArray
};
export const PermissionInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        disabledFn: `return data.inherit_from_parent`
      },
      {
        name: "caption",
        label: "Caption",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: false,
        disabled: false
      }
    ]
  ]
};
export const DesignConfigFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      // {
      //   name: 'name',
      //   label: 'Name',
      //   type: 'input',
      //   placeholder: 'Name',
      //   visible: true,
      //   required: true,
      //   disabled: false
      // },
      {
        name: "displayName",
        label: "DisplayName",
        type: "input",
        placeholder: "Caption",
        visible: true,
        required: true,
        disabled: false
      },
      {
        name: "componentType",
        label: "ComponentType",
        type: "select",
        placeholder: "ComponentType",
        visible: true,
        required: false,
        disabled: true,
        options: []
      }
    ]
    // [
    //   {
    //     name: 'type',
    //     label: 'DesignType',
    //     type: 'select',
    //     placeholder: 'DesignType',
    //     visible: true,
    //     required: true,
    //     disabled: false,
    //     options: []
    //   }
    // ]
  ],
  ComponentProps: []
};
export const DisplayInfoFormArray: Record<string, BasicFormItemDto[][]> = {
  Base: [
    [
      {
        name: "name",
        label: "Name",
        type: "input",
        placeholder: "Name",
        visible: true,
        required: true,
        disabled: false,
        readonly: true
      }
    ]
  ]
};
export const DivPropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      customSpan: "12"
    }
  ]
];
export const InputPropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "size",
      label: "Size",
      type: "select",
      placeholder: "Size",
      visible: true,
      required: false,
      disabled: false,
      options: [
        {
          value: "large",
          label: "大号"
        },
        {
          value: "default",
          label: "默认"
        },
        {
          value: "small",
          label: "小号"
        }
      ]
    },
    {
      name: "placeholder",
      label: "Placeholder",
      type: "input",
      placeholder: "Placeholder",
      visible: true,
      required: false,
      disabled: false
    }
  ],
  [
    {
      name: "disabled",
      label: "Disabled",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "6"
    },
    {
      name: "readonly",
      label: "Readonly",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "6"
    },
    {
      name: "allowClear",
      label: "AllowClear",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "6"
    },
    {
      name: "bordered",
      label: "Bordered",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "6"
    }
  ],
  [
    {
      name: "defaultValue",
      label: "DefaultValue",
      type: "input",
      placeholder: "DefaultValue",
      visible: true,
      required: false,
      disabled: false
    },
    {
      name: "maxlength",
      label: "Maxlength",
      type: "number-input",
      placeholder: "Maxlength",
      visible: true,
      required: false,
      disabled: false
    }
  ],
  [
    {
      name: "prefix",
      label: "Prefix",
      type: "input",
      placeholder: "Prefix",
      visible: true,
      required: false,
      disabled: false
    },
    {
      name: "suffix",
      label: "Suffix",
      type: "input",
      placeholder: "Suffix",
      visible: true,
      required: false,
      disabled: false
    }
  ],
  [
    {
      name: "addonBefore",
      label: "AddonBefore",
      type: "input",
      placeholder: "AddonBefore",
      visible: true,
      required: false,
      disabled: false
    },
    {
      name: "addonAfter",
      label: "AddonAfter",
      type: "input",
      placeholder: "AddonAfter",
      visible: true,
      required: false,
      disabled: false
    }
  ]
];
export const NumberInputPropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "size",
      label: "Size",
      type: "select",
      placeholder: "Size",
      visible: true,
      required: false,
      disabled: false,
      options: [
        {
          value: "large",
          label: "大号"
        },
        {
          value: "middle",
          label: "默认"
        },
        {
          value: "small",
          label: "小号"
        }
      ]
    }
  ],
  [
    {
      name: "disabled",
      label: "Disabled",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "6"
    },
    {
      name: "readonly",
      label: "Readonly",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "6"
    },
    {
      name: "bordered",
      label: "Bordered",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "6"
    },
    {
      name: "stringMode",
      label: "StringMode",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "6"
    }
  ],
  [
    {
      name: "defaultValue",
      label: "DefaultValue",
      type: "number-input",
      placeholder: "DefaultValue",
      visible: true,
      required: false,
      disabled: false,
      customSpan: "6"
    },
    {
      name: "min",
      label: "Min",
      type: "number-input",
      placeholder: "Min",
      visible: true,
      required: false,
      disabled: false,
      customSpan: "6"
    },
    {
      name: "max",
      label: "Max",
      type: "number-input",
      placeholder: "Max",
      visible: true,
      required: false,
      disabled: false,
      customSpan: "6"
    },
    {
      name: "step",
      label: "Step",
      type: "number-input",
      placeholder: "Step",
      visible: true,
      required: false,
      disabled: false,
      customSpan: "6"
    }
  ]
];
export const IconPropsFormArray: BasicFormItemDto[][] = [
  // [
  //   {
  //     name: 'type',
  //     label: 'IconType',
  //     type: 'select',
  //     placeholder: 'IconType',
  //     visible: true,
  //     required: false,
  //     disabled: false,
  //     options: [
  //       {
  //         value: 'common',
  //         label: '通用组件包'
  //       },
  //       {
  //         value: 'custom',
  //         label: '自定义引入'
  //       }
  //     ]
  //   },
  //   {
  //     name: 'icon',
  //     label: 'Icon',
  //     type: 'input',
  //     placeholder: 'Icon',
  //     visible: true,
  //     required: false,
  //     disabled: false
  //   }
  // ],
  // [
  //   {
  //     name: 'title',
  //     label: 'Title',
  //     type: 'input',
  //     placeholder: 'Title',
  //     visible: true,
  //     required: false,
  //     disabled: false
  //   },
  //   {
  //     name: 'rotate',
  //     label: 'Rotate',
  //     type: 'number-input',
  //     placeholder: 'Rotate',
  //     visible: true,
  //     required: false,
  //     disabled: false
  //   }
  // ],
  [
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "12"
    }
    // {
    //   name: 'spin',
    //   label: 'Spin',
    //   type: 'checkbox',
    //   placeholder: '',
    //   visible: true,
    //   required: false,
    //   disabled: false,
    //   fill: true,
    //   customSpan: '12'
    // }
  ]
];
export const ButtonPropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "text",
      label: "Text",
      type: "input",
      placeholder: "Text",
      visible: true,
      required: false,
      disabled: false
    },
    {
      name: "icon",
      label: "Icon",
      type: "input",
      placeholder: "Icon",
      visible: true,
      required: false,
      disabled: false
    }
  ],
  [
    {
      name: "size",
      label: "Size",
      type: "select",
      placeholder: "Size",
      visible: true,
      required: false,
      disabled: false,
      options: [
        {
          value: "large",
          label: "大号"
        },
        {
          value: "middle",
          label: "中号"
        },
        {
          value: "small",
          label: "小号"
        }
      ]
    },
    {
      name: "type",
      label: "ButtonType",
      type: "select",
      placeholder: "ButtonType",
      visible: true,
      required: false,
      disabled: false,
      options: [
        {
          value: "primary",
          label: "主要(蓝色)"
        },
        {
          value: "default",
          label: "默认(有边框)"
        },
        {
          value: "dashed",
          label: "虚线"
        },
        {
          value: "link",
          label: "链接"
        },
        {
          value: "text",
          label: "文本(无边框)"
        }
      ]
    },
    {
      name: "shape",
      label: "Shape",
      type: "select",
      placeholder: "Shape",
      visible: true,
      required: false,
      disabled: false,
      options: [
        {
          value: "default",
          label: "默认"
        },
        {
          value: "circle",
          label: "圆形"
        },
        {
          value: "round",
          label: "圆角"
        }
      ]
    }
  ],
  [
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "8"
    },
    {
      name: "disabled",
      label: "Disabled",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "8"
    },
    {
      name: "ghost",
      label: "Ghost",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "8"
    }
  ],
  [
    {
      name: "danger",
      label: "Danger",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "8"
    },
    {
      name: "block",
      label: "Block",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "8"
    },
    {
      name: "loading",
      label: "Loading",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: false,
      // hideLabel: true,
      customSpan: "8"
    }
  ]
];
export const TextPropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "12"
    },
    {
      name: "mappedObject",
      label: "MappedObject",
      type: "field-select",
      placeholder: "请选择数据对象",
      visible: true,
      required: false,
      disabled: false,
      options: []
    }
  ],
  // {
  //   name: 'mappedSource',
  //   label: 'MappedSource',
  //   type: 'select',
  //   placeholder: '请选择数据来源',
  //   visible: true,
  //   required: false,
  //   disabled: false,
  //   options: [],
  //   data: ['Dictionary', 'Module', 'DataFill', 'DataLink', 'DataQuery']
  // },
  [
    {
      name: "fieldName",
      label: "FieldName",
      type: "input",
      placeholder: "例:view.title_field",
      visible: true,
      required: false,
      disabled: false,
      readonly: true
    },
    {
      name: "defaultData",
      label: "DefaultData",
      type: "input",
      placeholder: "DefaultData",
      visible: true,
      required: false,
      disabled: false
    }
  ]
];
export const DropdownPropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "12"
    }
  ],
  [
    {
      name: "slot:menuData",
      label: "menuData",
      type: "slot",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true
    }
  ]
];
export const FormPropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "12"
    },
    {
      name: "col",
      label: "Col",
      type: "number-input",
      placeholder: "Col",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "12"
    }
  ],
  [
    {
      name: "labelColSpan",
      label: "LabelColSpan",
      type: "number-input",
      placeholder: "LabelColSpan",
      visible: true,
      required: false,
      disabled: false
    },
    {
      name: "wrapperColSpan",
      label: "WrapperColSpan",
      type: "number-input",
      placeholder: "WrapperColSpan",
      visible: true,
      required: false,
      disabled: false
    }
  ]
];
export const FormItemPropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "12"
    },
    {
      name: "colon",
      label: "Colon",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "12"
    }
  ]
];
export const TablePropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "8"
    },
    {
      name: "size",
      label: "Size",
      type: "select",
      placeholder: "Size",
      visible: true,
      required: false,
      disabled: false,
      options: [
        {
          value: "large",
          label: "默认"
        },
        {
          value: "middle",
          label: "中等"
        },
        {
          value: "small",
          label: "较小"
        }
      ],
      fill: true,
      customSpan: "8"
    },
    {
      name: "pageSize",
      label: "PageSize",
      type: "number-input",
      placeholder: "PageSize",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "8"
    }
  ],
  [
    {
      name: "bordered",
      label: "Bordered",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "8"
    },
    {
      name: "showIndex",
      label: "ShowIndex",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "8"
    },
    {
      name: "singleMode",
      label: "SingleMode",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "8"
    }
  ]
];
export const TableItemPropsFormArray: BasicFormItemDto[][] = [
  [
    {
      name: "visible",
      label: "Visible",
      type: "checkbox",
      placeholder: "",
      visible: true,
      required: false,
      disabled: false,
      fill: true,
      customSpan: "12"
    },
    {
      name: "width",
      label: "Width",
      type: "number-input",
      placeholder: "Width",
      visible: true,
      required: false,
      disabled: false
    }
  ],
  [
    {
      name: "dataIndex",
      label: "DataIndex",
      type: "input",
      placeholder: "DataIndex",
      visible: true,
      required: false,
      disabled: false
    },
    {
      name: "title",
      label: "FieldTitle",
      type: "input",
      placeholder: "FieldTitle",
      visible: true,
      required: false,
      disabled: false
    }
  ],
  [
    {
      name: "type",
      label: "Type",
      type: "select",
      placeholder: "Type",
      visible: true,
      required: false,
      disabled: false,
      options: [
        {
          value: "string",
          label: "字符串"
        },
        {
          value: "boolean",
          label: "是/否"
        },
        {
          value: "number",
          label: "数字"
        },
        {
          value: "date",
          label: "日期"
        },
        {
          value: "time",
          label: "时间"
        }
      ]
    }
  ]
];
export const ComponentPropsFormArrayMappedData: Record<
  DesignerComponentType,
  BasicFormItemDto[][]
> = {
  div: DivPropsFormArray,
  input: InputPropsFormArray,
  "number-input": NumberInputPropsFormArray,
  icon: IconPropsFormArray,
  button: ButtonPropsFormArray,
  text: TextPropsFormArray,
  field: TextPropsFormArray,
  "dropdown-menu": DropdownPropsFormArray,
  form: FormPropsFormArray,
  "form-item": FormItemPropsFormArray,
  table: TablePropsFormArray,
  "table-item": TableItemPropsFormArray
};
