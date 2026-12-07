/* 定义 AgentAction 协议、执行预检与回执类型，以及字段和控件的约束。 */
import type {
  AccountCheckInfoDto,
  AccountDto,
  ConditionalJointType,
  ConditionalLogicalSymbolType,
  EmbeddedDto,
  ExecuteActionType,
  TriggerType
} from "@/model/account-model";
import type {
  AlignmentType,
  BasicDataType,
  BehaviorPropertiesDto,
  DataEditType,
  DataPropertiesDto,
  DataSortKindType,
  DataSummaryType,
  DataType,
  EditModeType,
  EncryptionType,
  FieldEditPropertiesDto,
  FieldSearchPropertiesDto,
  FieldSortKindType,
  GroupEditPropertiesDto,
  GroupSearchPropertiesDto,
  GroupViewPropertiesDto,
  ImageInfoDto,
  ImageTextInfoDto,
  LabelPositionType,
  LinkType,
  MajorCategoryType,
  OpAttributesType,
  OutPutSortKindType
} from "@/model/properties-model";
import {
  GroupDefaultSystemFields,
  ModuleDefaultSystemFields
} from "@/model/const/tree";
import type {
  FormulaEditorType,
  ImageEditorType,
  ListContentEditorType
} from "#/form";
import type { AgentManifest } from "@/utils/agent-manifest";

export interface VerifyIssueSnapshot {
  key: string;
  major: MajorCategoryType;
  level: "error" | "warning";
  path: string;
  msg: string;
  value: string;
}

export interface VerifyDiffSummary {
  beforeErrors: number;
  beforeWarnings: number;
  afterErrors: number;
  afterWarnings: number;
  fixedCount: number;
  newErrors: VerifyIssueSnapshot[];
  newWarnings: VerifyIssueSnapshot[];
}

export interface TrimIssueTarget {
  majorKey: MajorCategoryType;
  type: AccountCheckInfoDto["type"];
  path: string;
  value: string;
}

export interface FieldButtonLinkSpec {
  linkClassName: LinkType;
  objectName: string;
  objectId?: string | null;
  catalogue?: boolean;
  thumbnails?: boolean;
}

export interface FieldComboItemsSpec {
  itemsClassName: ListContentEditorType;
  items?: string;
  fieldName?: string;
  conditions?: string;
  sortKind?: FieldSortKindType;
  sql?: string;
}

export interface FieldFormulaSpec {
  formulaClassName: FormulaEditorType;
  formula?: string | null;
  conditions?: string | null;
  divisorGuard?: string[];
}

export interface FieldViewSpec {
  alignment?: AlignmentType;
  fixed?: boolean;
  hint?: string | null;
  showInGridList?: string[];
  sizing?: boolean;
  sortKind?: DataSortKindType;
  summary?: DataSummaryType;
  width?: number;
  footFormulaClassName?: "None" | "CalcField";
  footFormula?: string | null;
  footFormat?: string | null;
  footPrefix?: string | null;
  footSuffix?: string | null;
}

export const FIELD_EDIT_PATCH_EXCLUDED = [
  "link",
  "link_class_name",
  "object_name",
  "items",
  "items_class_name",
  "formatsList",
  "dataButtonsList"
] as const satisfies readonly (keyof FieldEditPropertiesDto)[];

export type FieldEditPatchSpec = Partial<
  Omit<FieldEditPropertiesDto, (typeof FIELD_EDIT_PATCH_EXCLUDED)[number]>
>;
export type FieldSearchSpec = Partial<FieldSearchPropertiesDto>;
export type FieldDataPatchSpec = Partial<
  Pick<
    DataPropertiesDto,
    "store_in_document" | "default_data" | "scale" | "size"
  >
>;

export interface NewFieldSpec {
  name: string;
  caption?: string;
  column: string;
  dataType: BasicDataType;
  fieldType?: DataType;
  required?: boolean;
  unique?: boolean;
  indexed?: boolean;
  notZero?: boolean;
  scale?: number;
  size?: number;
  defaultData?: string | null;
  storeInDocument?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  visible?: boolean;
  enabled?: boolean;
  editor?: DataEditType;
  columns?: number;
  newLine?: boolean;
  rows?: number;
  charCase?: FieldEditPropertiesDto["char_case"];
  scrollBars?: FieldEditPropertiesDto["scroll_bars"];
  passwordChar?: string;
  editFormat?: string | null;
  dropDownListStyle?: FieldEditPropertiesDto["drop_down_list_style"];
  delimiter?: string | null;
  displayFormat?: string | null;
  nullable?: boolean;
  useThousandSeparator?: boolean;
  alignment?: AlignmentType;
  searchType?: FieldSearchPropertiesDto["search_type"];
  searchDefaultData?: string | null;
  search?: FieldSearchSpec;
  editPatch?: FieldEditPatchSpec;
  dataPatch?: FieldDataPatchSpec;
  definition?: string | null;
  formula?: FieldFormulaSpec;
  buttonLink?: FieldButtonLinkSpec;
  comboItems?: FieldComboItemsSpec;
  view?: FieldViewSpec;
  translations?: Record<string, string>;
}

export interface FieldUpdatePatch {
  caption?: string;
  dataType?: BasicDataType;
  fieldType?: DataType;
  required?: boolean;
  unique?: boolean;
  indexed?: boolean;
  notZero?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  visible?: boolean;
  enabled?: boolean;
  scale?: number;
  size?: number;
  defaultData?: string | null;
  storeInDocument?: boolean;
  editor?: DataEditType;
  columns?: number;
  newLine?: boolean;
  rows?: number;
  charCase?: FieldEditPropertiesDto["char_case"];
  scrollBars?: FieldEditPropertiesDto["scroll_bars"];
  passwordChar?: string;
  editFormat?: string | null;
  dropDownListStyle?: FieldEditPropertiesDto["drop_down_list_style"];
  delimiter?: string | null;
  displayFormat?: string | null;
  nullable?: boolean;
  useThousandSeparator?: boolean;
  alignment?: AlignmentType;
  searchType?: FieldSearchPropertiesDto["search_type"];
  searchDefaultData?: string | null;
  search?: FieldSearchSpec;
  editPatch?: FieldEditPatchSpec;
  dataPatch?: FieldDataPatchSpec;
  definition?: string | null;
  formula?: FieldFormulaSpec;
  buttonLink?: FieldButtonLinkSpec;
  comboItems?: FieldComboItemsSpec;
  view?: FieldViewSpec;
  translations?: Record<string, string>;
}

export interface RuleParamSpec {
  name: string;
  caption?: string;
  dataType?: BasicDataType;
  defaultData?: string | null;
}

export interface FillRuleSpec {
  name: string;
  caption?: string;
  attributes?: OpAttributesType[];
  propertiesClassName: ListContentEditorType;
  conditions?: string;
  sql?: string;
  buttonVisible?: boolean;
  buttonEmbedded?: boolean;
  params?: RuleParamSpec[];
  output?: Array<{
    name?: string;
    sourceField: string;
    destField: string;
    joinConditions?: string | null;
    sortKind?: OutPutSortKindType | null;
    summary?: DataSummaryType | null;
    dataType?: BasicDataType | null;
    visible?: boolean;
    searchable?: boolean;
    width?: number;
    translations?: Record<string, string>;
  }>;
  translations?: Record<string, string>;
}

export interface LinkRuleSpec {
  name: string;
  caption?: string;
  propertiesClassName: ListContentEditorType;
  targetModule: string;
  fieldName?: string;
  conditions?: string;
  sql?: string;
  buttonVisible?: boolean;
  buttonEmbedded?: boolean;
  translations?: Record<string, string>;
}

export interface QueryRuleSpec {
  name: string;
  caption?: string;
  propertiesClassName: ListContentEditorType;
  targetModule: string;
  targetFieldName?: string;
  conditions?: string;
  sql?: string;
  buttonVisible?: boolean;
  buttonEmbedded?: boolean;
  embedded?: Partial<EmbeddedDto>;
  params?: RuleParamSpec[];
  output?: Array<{
    name: string;
    fieldName: string;
    displayFormat?: string;
    footerSummary?: DataSummaryType | null;
    joinConditions?: string | null;
    sortKind?: OutPutSortKindType | null;
    summary?: DataSummaryType | null;
    visible?: boolean;
    width?: number;
    translations?: Record<string, string>;
  }>;
  translations?: Record<string, string>;
}

export interface ConditionRuleSpec {
  name: string;
  mode?: ConditionalJointType | null;
  trigger: TriggerType[];
  triggerFields?: string[];
  ifList: Array<{
    dataField: string;
    logicalSymbol: ConditionalLogicalSymbolType;
    dataValue: any;
    dataType?: BasicDataType;
    mode?: ConditionalJointType | null;
  }>;
  matchedList: Array<{
    action: ExecuteActionType;
    controlData: string;
    controlType: "module" | "mainT" | "childT" | "mainF" | "childF";
    controlDataProps?: string | null;
    controlProps?: string | null;
    changeData: any;
    params?: any;
  }>;
  unmatchedList?: Array<{
    action: ExecuteActionType;
    controlData: string;
    controlType: "module" | "mainT" | "childT" | "mainF" | "childF";
    controlDataProps?: string | null;
    controlProps?: string | null;
    changeData: any;
    params?: any;
  }>;
}

export interface GroupInputSpec {
  name: string;
  caption?: string;
  isTable: boolean;
  tableName?: string;
  fields?: NewFieldSpec[];
  translations?: Record<string, string>;
}

export type AgentAction =
  | {
      type: "add_catalog";
      manifest: AgentManifest;
    }
  | {
      type: "add_catalog";
      catalogName?: string;
    }
  | {
      type: "delete_catalog";
      catalogName: string;
    }
  | {
      type: "add_module";
      catalogName: string;
      createCatalogIfMissing?: boolean;
      module: {
        name: string;
        caption?: string;
        table: string;
        titleField?: string;
        userDefine?: boolean;
        encryption?: EncryptionType;
        advanceSearch?: boolean;
        groups?: GroupInputSpec[];
        translations?: Record<string, string>;
      };
    }
  | {
      type: "update_module";
      moduleName: string;
      patch: {
        caption?: string;
        disabled?: boolean;
        titleField?: string;
        advanceSearch?: boolean;
        userDefine?: boolean;
        viewSql?: string;
        encryption?: EncryptionType;
        behavior?: Partial<BehaviorPropertiesDto>;
        snapshotClassName?: ImageEditorType;
        snapshot?: Partial<ImageInfoDto>;
        thumbnailsClassName?: ImageEditorType;
        thumbnails?: Partial<ImageTextInfoDto>;
        translations?: Record<string, string>;
      };
    }
  | {
      type: "delete_module";
      moduleName: string;
      force?: boolean;
    }
  | {
      type: "add_group";
      moduleName: string;
      group: GroupInputSpec;
    }
  | {
      type: "update_group";
      moduleName: string;
      groupName: string;
      patch: {
        caption?: string;
        disabled?: boolean;
        columns?: number;
        previewColumns?: number;
        groupIndex?: number;
        labelSpacing?: number;
        readOnly?: boolean;
        visible?: boolean;
        enabled?: boolean;
        expanded?: boolean;
        mode?: EditModeType;
        labelPosition?: LabelPositionType;
        searchable?: boolean;
        showInParent?: boolean;
        autoWidth?: boolean;
        height?: number;
        editPatch?: Partial<GroupEditPropertiesDto>;
        searchPatch?: Partial<GroupSearchPropertiesDto>;
        viewPatch?: Partial<GroupViewPropertiesDto>;
        translations?: Record<string, string>;
      };
    }
  | {
      type: "delete_group";
      moduleName: string;
      groupName: string;
      force?: boolean;
    }
  | {
      type: "add_dictionary";
      dictionary: {
        name: string;
        caption?: string;
        table: string;
        fields?: NewFieldSpec[];
        translations?: Record<string, string>;
      };
    }
  | {
      type: "update_dictionary";
      dictionaryName: string;
      patch: {
        caption?: string;
        disabled?: boolean;
        translations?: Record<string, string>;
        editPatch?: Partial<GroupEditPropertiesDto>;
      };
    }
  | {
      type: "delete_dictionary";
      dictionaryName: string;
      force?: boolean;
    }
  | {
      type: "add_dictionary_field";
      dictionaryName: string;
      field: NewFieldSpec;
    }
  | {
      type: "update_dictionary_field";
      dictionaryName: string;
      fieldName: string;
      force?: boolean;
      patch: FieldUpdatePatch;
    }
  | {
      type: "delete_dictionary_field";
      dictionaryName: string;
      fieldName: string;
      force?: boolean;
    }
  | {
      type: "upsert_languages";
      codes: string[];
      translations?: Record<string, Record<string, string>>;
    }
  | {
      type: "trim_whitespace";
      targets?: TrimIssueTarget[];
    }
  | {
      type: "rename_object";
      scope:
        | "module"
        | "group"
        | "field"
        | "dictionary"
        | "fill"
        | "link"
        | "query";
      oldPath: string;
      newName: string;
    }
  | {
      type: "add_field";
      moduleName: string;
      groupName?: string;
      field: NewFieldSpec;
    }
  | {
      type: "update_field";
      moduleName: string;
      groupName?: string;
      fieldName: string;
      force?: boolean;
      patch: FieldUpdatePatch;
    }
  | {
      type: "delete_field";
      moduleName: string;
      groupName?: string;
      fieldName: string;
      force?: boolean;
    }
  | {
      type: "upsert_fill";
      moduleName: string;
      fill: FillRuleSpec;
    }
  | {
      type: "delete_fill";
      moduleName: string;
      fillName: string;
      force?: boolean;
    }
  | {
      type: "upsert_link";
      moduleName: string;
      link: LinkRuleSpec;
    }
  | {
      type: "delete_link";
      moduleName: string;
      linkName: string;
      force?: boolean;
    }
  | {
      type: "upsert_query";
      moduleName: string;
      query: QueryRuleSpec;
    }
  | {
      type: "delete_query";
      moduleName: string;
      queryName: string;
      force?: boolean;
    }
  | {
      type: "upsert_condition_rule";
      moduleName: string;
      groupName?: string;
      rule: ConditionRuleSpec;
    }
  | {
      type: "delete_condition_rule";
      moduleName: string;
      groupName?: string;
      ruleName: string;
    };

export type PreflightBlockCode =
  | "SYSTEM_FIELD_CONFLICT"
  | "READONLY_FORMULA_OVERRIDE"
  | "INCOMPATIBLE_TYPE_CONVERSION"
  | "STRONG_DEPENDENCY_DELETE"
  | "INVALID_EDITOR_FOR_TYPE"
  | "DUPLICATE_NAME_OR_TABLE"
  | "TARGET_NOT_FOUND"
  | "AMBIGUOUS_TARGET"
  | "CIRCULAR_FORMULA_DEPENDENCY"
  | "INVALID_CONTRACT";

export interface PreflightBlockedItem {
  actionIndex: number;
  actionType: AgentAction["type"];
  code: PreflightBlockCode;
  targetPath: string;
  reason: string;
  suggestion: string;
  impactedModules: string[];
}

export interface PreflightImpactItem {
  targetPath: string;
  impactedModules: string[];
  usages: string[];
  impactedModulePath: string[];
}

export interface ActionDiffChange {
  label: string;
  before?: string;
  after?: string;
}

export interface ActionDiffItem {
  actionIndex: number;
  actionType: AgentAction["type"];
  targetLabel: string;
  navKind:
    | "module"
    | "group"
    | "field"
    | "dictionary"
    | "dict_field"
    | "fill"
    | "link"
    | "query"
    | "condition"
    | "account";
  catalogRid?: string;
  moduleName?: string;
  groupName?: string;
  fieldName?: string;
  dictionaryName?: string;
  changes: ActionDiffChange[];
}

export interface PreflightActionOutcome {
  actionIndex: number;
  action: AgentAction;
  status: "executable" | "blocked";
  summary: string;
  blocked?: PreflightBlockedItem;
  diff?: ActionDiffItem;
}

export interface PreflightResult {
  ok: boolean;
  accountKey: string;
  accountFingerprint: string;
  executableActions: AgentAction[];
  blockedItems: PreflightBlockedItem[];
  outcomes: PreflightActionOutcome[];
  impacts: PreflightImpactItem[];
  omittedModules: string[];
  verifyDiff: VerifyDiffSummary | null;
  simulatedAfter: AccountDto | null;
}

export interface ExecuteActionsOptions {
  allowNewErrors?: boolean;
  allowBlockedPartial?: boolean;
  expectedAccountKey?: string;
  expectedFingerprint?: string;
  confirmedCatalogDeletion?: boolean;
}

export interface ExecuteActionsResult {
  before: AccountDto;
  after: AccountDto;
  afterFingerprint: string;
  targetAccountKey: string;
  summaryLines: string[];
  diffItems?: ActionDiffItem[];
  verifyDiff: VerifyDiffSummary;
  preflight: PreflightResult;
}

export interface PendingRename {
  scope:
    | "module"
    | "group"
    | "field"
    | "dictionary"
    | "fill"
    | "link"
    | "query";
  oldPath: string;
  newName: string;
  moduleName?: string;
  groupIsTable?: boolean;
  groupName?: string;
  ruleRid?: string;
}

export const MODULE_SYSTEM_FIELD_SET = new Set(
  ModuleDefaultSystemFields.map(item => item.key)
);
export const GROUP_SYSTEM_FIELD_SET = new Set(
  GroupDefaultSystemFields.map(item => item.key)
);

export const VALID_EDITORS_BY_TYPE: Record<BasicDataType, DataEditType[]> = {
  dtString: [
    "TextEdit",
    "MaskEdit",
    "ComboBox",
    "CheckComboBox",
    "ButtonEdit",
    "HyperLinkEdit",
    "ChemicalEdit"
  ],
  dtInteger: [
    "SpinEdit",
    "CalcEdit",
    "CurrencyEdit",
    "TextEdit",
    "ComboBox",
    "ButtonEdit"
  ],
  dtFloat: [
    "SpinEdit",
    "CalcEdit",
    "CurrencyEdit",
    "TextEdit",
    "ComboBox",
    "ButtonEdit"
  ],
  dtBoolean: ["CheckBox"],
  dtDateTime: ["DateEdit", "TimeEdit"],
  dtMemo: ["Memo", "Mark", "HTML"],
  dtImage: ["Image"],
  dtUrl: ["Url"],
  dtBinary: ["TextEdit"],
  dtTimeStamp: ["TextEdit"]
};

export const NUMERIC_EDITOR_DISPLAY_FORMAT = new Set<DataEditType>([
  "SpinEdit",
  "CalcEdit",
  "CurrencyEdit"
]);

export const BRACKET_REF_RE = /[@#]?\[([^\[\]\r\n]+)\]/g;
export const IDENTIFIER_RE = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/;

export class PreflightBlockError extends Error {
  constructor(public readonly blocked: PreflightBlockedItem) {
    super(blocked.reason);
    this.name = "PreflightBlockError";
  }
}

export function makeBlock(
  actionIndex: number,
  action: AgentAction,
  code: PreflightBlockCode,
  targetPath: string,
  reason: string,
  suggestion: string,
  impactedModules: string[] = []
): PreflightBlockedItem {
  return {
    actionIndex,
    actionType: action.type,
    code,
    targetPath,
    reason,
    suggestion,
    impactedModules
  };
}

export function isDataTypeConversionCompatible(
  from: BasicDataType,
  to: BasicDataType
): boolean {
  if (from === to) return true;
  if (from === "dtInteger" && to === "dtFloat") return true;
  if (from === "dtString" && to === "dtMemo") return true;
  return false;
}
