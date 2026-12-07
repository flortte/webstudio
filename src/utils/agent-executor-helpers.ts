/* 提供动作处理共用的对象定位、字段校验、引用更新及规则构造逻辑。 */
import { klona } from "klona";
import { isPlainObject } from "lodash-es";
import {
  CatalogInfoDto,
  FieldInfoDto,
  FillInfoDto,
  FillParamsDto,
  GroupInfoDto,
  IfConditionsDto,
  ModuleInfoDto,
  type AccountDto
} from "@/model/account-model";
import {
  FieldEditPropertiesDto,
  FieldEditItemsEditorDto,
  FieldEditLinkDto,
  FieldSearchPropertiesDto,
  FieldViewPropertiesDto,
  FormulaEditorDto,
  type DataEditType,
  type DataType,
  type DataPropertiesDto,
  type LinkType,
  type MajorCategoryType
} from "@/model/properties-model";
import type { FormulaEditorType } from "#/form";
import { AccountHelper } from "@/utils/account-helper";
import type { AccountLineageIndex } from "@/utils/agent-lineage";
import { fieldTypes } from "@/utils/agent-manifest";
import {
  BRACKET_REF_RE,
  FIELD_EDIT_PATCH_EXCLUDED,
  GROUP_SYSTEM_FIELD_SET,
  IDENTIFIER_RE,
  MODULE_SYSTEM_FIELD_SET,
  NUMERIC_EDITOR_DISPLAY_FORMAT,
  PreflightBlockError,
  VALID_EDITORS_BY_TYPE,
  makeBlock,
  type AgentAction,
  type FieldButtonLinkSpec,
  type FieldComboItemsSpec,
  type FieldFormulaSpec,
  type FieldUpdatePatch,
  type FieldViewSpec,
  type GroupInputSpec,
  type NewFieldSpec,
  type PendingRename,
  type PreflightBlockedItem,
  type RuleParamSpec,
  type TrimIssueTarget
} from "@/utils/agent-executor-types";

export function normalizeLanguageCodes(account: AccountDto): string[] {
  const rawItem = account.UIProperties?.Languages?.Item as
    | Array<{ "@Name"?: string }>
    | { "@Name"?: string }
    | undefined;
  const list = !rawItem ? [] : Array.isArray(rawItem) ? rawItem : [rawItem];
  const codes = new Set<string>(["$00000804"]);
  for (const entry of list) {
    if (entry?.["@Name"]) codes.add(entry["@Name"]);
  }
  return [...codes];
}

export function syncNodeLanguages(
  node: { name?: string | null; languages?: any } | null | undefined,
  codes: string[],
  translations?: Record<string, Record<string, string>>,
  perNodeTranslations?: Record<string, string>
) {
  if (!node) return;
  if (!node.languages || typeof node.languages !== "object") {
    node.languages = {};
  }
  const sourceName = node.name || "";
  for (const code of codes) {
    if (code === "$00000804") {
      if (perNodeTranslations?.[code]) {
        node.languages[code] = perNodeTranslations[code];
      } else if (!node.languages[code] && sourceName) {
        node.languages[code] = sourceName;
      }
      continue;
    }
    const direct = perNodeTranslations?.[code];
    const mapped = translations?.[code]?.[sourceName];
    if (typeof direct === "string") {
      node.languages[code] = direct;
    } else if (typeof mapped === "string") {
      node.languages[code] = mapped;
    } else if (node.languages[code] === undefined) {
      node.languages[code] = "";
    }
  }
}

export function syncModuleLanguages(
  mod: ModuleInfoDto,
  codes: string[],
  translations?: Record<string, Record<string, string>>
) {
  syncNodeLanguages(mod, codes, translations);
  for (const group of mod.groups || []) {
    syncNodeLanguages(group, codes, translations);
    for (const field of group.fields || []) {
      syncNodeLanguages(field, codes, translations);
    }
  }
  for (const fill of mod.Fills || []) {
    syncNodeLanguages(fill.button, codes, translations);
    for (const out of fill.properties?.output || []) {
      syncNodeLanguages(out, codes, translations);
    }
  }
  for (const link of mod.Links || []) {
    syncNodeLanguages(link.button, codes, translations);
  }
  for (const query of mod.Queries || []) {
    syncNodeLanguages(query.button, codes, translations);
    for (const out of query.properties?.output || []) {
      syncNodeLanguages(out, codes, translations);
    }
  }
}

/**
 * 直接遍历整套 AccountDto 节点树，同步写入 UIProperties.Languages.Item 与各节点 languages 键值
 */
export function populateAccountLanguages(
  account: AccountDto,
  addedCodes: string[],
  translations?: Record<string, Record<string, string>>
): string[] {
  const merged = new Set(normalizeLanguageCodes(account));
  for (const code of addedCodes) {
    if (code) merged.add(code);
  }
  const finalCodes = [...merged];
  if (!account.UIProperties) {
    account.UIProperties = { Languages: { Item: [] } };
  }
  if (!account.UIProperties.Languages) {
    account.UIProperties.Languages = { Item: [] };
  }
  account.UIProperties.Languages.Item = finalCodes.map(code => ({
    "@Name": code
  }));

  for (const dict of account.dictionaries || []) {
    syncNodeLanguages(dict, finalCodes, translations);
    for (const f of dict.fields || []) {
      syncNodeLanguages(f, finalCodes, translations);
    }
  }
  for (const catalog of account.catalogs || []) {
    syncNodeLanguages(catalog, finalCodes, translations);
    for (const mod of catalog.modules || []) {
      syncModuleLanguages(mod, finalCodes, translations);
    }
  }
  for (const perm of account.permissions || []) {
    syncNodeLanguages(perm, finalCodes, translations);
  }
  for (const res of account.language_resources || []) {
    syncNodeLanguages(res, finalCodes, translations);
  }
  return finalCodes;
}

export function findModuleLocation(
  account: AccountDto,
  moduleName: string
): {
  catalog: CatalogInfoDto;
  module: ModuleInfoDto;
  catalogIndex: number;
  moduleIndex: number;
} | null {
  for (let caIndex = 0; caIndex < (account.catalogs || []).length; caIndex++) {
    const catalog = account.catalogs[caIndex];
    const moIndex = (catalog.modules || []).findIndex(
      m => m.name === moduleName
    );
    if (moIndex >= 0) {
      return {
        catalog,
        module: catalog.modules[moIndex],
        catalogIndex: caIndex,
        moduleIndex: moIndex
      };
    }
  }
  return null;
}

function findModuleFieldMatches(
  module: ModuleInfoDto,
  fieldName: string,
  groupName?: string
): Array<{ group: GroupInfoDto; fieldIndex: number; field: FieldInfoDto }> {
  const matches: Array<{ group: GroupInfoDto; fieldIndex: number; field: FieldInfoDto }> = [];
  for (const group of module.groups || []) {
    if (groupName && group.name !== groupName) continue;
    (group.fields || []).forEach((field, fieldIndex) => {
      if (field.name === fieldName || `${group.name}.${field.name}` === fieldName) {
        matches.push({ group, fieldIndex, field });
      }
    });
  }
  return matches;
}

export function requireModuleLocation(
  account: AccountDto,
  moduleName: string,
  actionIndex: number,
  action: AgentAction
) {
  const loc = findModuleLocation(account, moduleName);
  if (!loc) {
    throw new PreflightBlockError(
      makeBlock(
        actionIndex,
        action,
        "TARGET_NOT_FOUND",
        moduleName,
        `未找到模块「${moduleName}」`,
        "请确认目标模块名称"
      )
    );
  }
  return loc;
}

export function requireModuleField(
  module: ModuleInfoDto,
  moduleName: string,
  fieldName: string,
  groupName: string | undefined,
  actionIndex: number,
  action: AgentAction
) {
  const matches = findModuleFieldMatches(module, fieldName, groupName);
  if (matches.length > 1) {
    const groups = [...new Set(matches.map(({ group }) => group.name))];
    throw new PreflightBlockError(makeBlock(
      actionIndex, action, "AMBIGUOUS_TARGET", `${moduleName}.${fieldName}`,
      `字段「${fieldName}」在目标模块存在多个匹配项（${groups.join("、")}）`,
      "请确认字段所在的字段集，再提供 groupName 或完整字段路径"
    ));
  }
  const resolved = matches[0];
  if (!resolved) {
    throw new PreflightBlockError(
      makeBlock(
        actionIndex,
        action,
        "TARGET_NOT_FOUND",
        `${moduleName}.${fieldName}`,
        `未找到字段「${moduleName}.${fieldName}」`,
        "请确认字段名称与分组"
      )
    );
  }
  return resolved;
}

export function collectUsedTableNames(account: AccountDto): Set<string> {
  const used = new Set<string>();
  for (const dict of account.dictionaries || []) {
    if (dict.table_name) used.add(dict.table_name.toLowerCase());
  }
  for (const catalog of account.catalogs || []) {
    for (const mod of catalog.modules || []) {
      if (mod.table_name) used.add(mod.table_name.toLowerCase());
      for (const grp of mod.groups || []) {
        if (grp.is_table && grp.db?.table_name) {
          used.add(grp.db.table_name.toLowerCase());
        }
      }
    }
  }
  return used;
}

export function hasFieldNameConflict(
  mod: ModuleInfoDto,
  group: GroupInfoDto,
  fieldName: string,
  ignoreFieldRid?: string
): boolean {
  if (group.is_table) {
    return (group.fields || []).some(
      f => f.rid !== ignoreFieldRid && f.name === fieldName
    );
  }
  return (mod.groups || [])
    .filter(g => !g.is_table)
    .some(g =>
      (g.fields || []).some(
        f => f.rid !== ignoreFieldRid && f.name === fieldName
      )
    );
}

export function hasColumnNameConflict(
  mod: ModuleInfoDto,
  group: GroupInfoDto,
  column: string,
  ignoreFieldRid?: string
): boolean {
  const targetLower = column.trim().toLowerCase();
  if (group.is_table) {
    return (group.fields || []).some(
      f =>
        f.rid !== ignoreFieldRid &&
        f.data?.field_name?.trim().toLowerCase() === targetLower
    );
  }
  return (mod.groups || [])
    .filter(g => !g.is_table)
    .some(g =>
      (g.fields || []).some(
        f =>
          f.rid !== ignoreFieldRid &&
          f.data?.field_name?.trim().toLowerCase() === targetLower
      )
    );
}

export function isFieldComputedOrVirtual(
  fieldType: DataType,
  formulaClassName: FormulaEditorType | null | undefined
): boolean {
  return (
    fieldType === "Temporary" ||
    formulaClassName === "CalcField" ||
    formulaClassName === "StatisticField"
  );
}

export function ensureEditorDefaults(field: FieldInfoDto, editor: DataEditType) {
  field.edit.editor = editor;
  if (NUMERIC_EDITOR_DISPLAY_FORMAT.has(editor) && !field.edit.display_format) {
    field.edit.display_format = "#,##.00";
  }
  if (editor === "DateEdit" && !field.edit.kind) {
    field.edit.kind = "ckDate";
  }
  if (editor === "ButtonEdit" && !field.edit.link) {
    field.edit.link = FieldEditLinkDto.create();
  }
  if (
    (editor === "ComboBox" || editor === "CheckComboBox") &&
    !field.edit.items
  ) {
    field.edit.items = FieldEditItemsEditorDto.create();
    if (!field.edit.items_class_name) {
      field.edit.items_class_name = "None";
    }
  }
}

export function applyFieldAttributes(
  field: FieldInfoDto,
  flags: {
    required?: boolean;
    unique?: boolean;
    indexed?: boolean;
    notZero?: boolean;
  }
) {
  const attrs = new Set<string>(field.data.attributesList || []);
  const toggle = (flag: boolean | undefined, attr: string) => {
    if (flag === true) attrs.add(attr);
    else if (flag === false) attrs.delete(attr);
  };
  toggle(flags.required, "faNotNull");
  toggle(flags.unique, "faDistinct");
  toggle(flags.indexed, "faIndex");
  toggle(flags.notZero, "faNotZero");
  field.data.attributesList = [...attrs];
  field.data.attributes = `[${field.data.attributesList.join(", ")}]`;
}

function resolveButtonLinkTargetId(
  mod: ModuleInfoDto | null,
  spec: FieldButtonLinkSpec
): string | null | undefined {
  if (spec.objectId !== undefined) return spec.objectId;
  if (!mod) return null;
  if (spec.linkClassName === "DataFill") {
    return mod.Fills?.find(f => f.name === spec.objectName)?.rid ?? null;
  }
  if (spec.linkClassName === "DataLink") {
    return mod.Links?.find(l => l.name === spec.objectName)?.rid ?? null;
  }
  if (spec.linkClassName === "DataQuery") {
    return mod.Queries?.find(q => q.name === spec.objectName)?.rid ?? null;
  }
  return null;
}

export function applyFieldViewSpec(field: FieldInfoDto, view?: FieldViewSpec) {
  if (!view) return;
  assignDefined(field.view, {
    alignment: view.alignment,
    fixed: view.fixed,
    hint: view.hint,
    sizing: view.sizing,
    sort_kind: view.sortKind,
    summary: view.summary,
    width: view.width,
    foot_calculation_format: view.footFormat,
    foot_calculation_prefix: view.footPrefix,
    foot_calculation_suffix: view.footSuffix
  }, FieldViewPropertiesDto.create());
  if (view.showInGridList !== undefined) {
    if (!Array.isArray(view.showInGridList) || view.showInGridList.some(item => typeof item !== "string")) {
      throw new Error("表格显示位置必须是字符串数组");
    }
    field.view.ShowInGridList = [...view.showInGridList];
    field.view.show_in_grid = `[${view.showInGridList.join(", ")}]`;
  }
  if (view.footFormulaClassName !== undefined) {
    if (view.footFormulaClassName !== "None" && view.footFormulaClassName !== "CalcField") {
      throw new Error("不支持的表尾计算类型");
    }
    field.view.foot_calculation_formula_class_name = view.footFormulaClassName;
    if (view.footFormulaClassName === "None") {
      field.view.foot_calculation_formula = FormulaEditorDto.create();
    }
  }
  if (view.footFormula !== undefined) {
    const formula = field.view.foot_calculation_formula ??= FormulaEditorDto.create();
    assignDefined(formula, { formula: view.footFormula }, { formula: null });
  }
}

export function applyFieldFormulaAndControl(
  field: FieldInfoDto,
  mod: ModuleInfoDto | null,
  spec: {
    definition?: string | null;
    formula?: FieldFormulaSpec;
    buttonLink?: FieldButtonLinkSpec;
    comboItems?: FieldComboItemsSpec;
    view?: FieldViewSpec;
  }
) {
  if (spec.definition !== undefined) {
    field.data.definition = spec.definition;
  }
  if (spec.formula) {
    field.data.formula_class_name = spec.formula.formulaClassName;
    if (spec.formula.formulaClassName === "None") {
      field.data.formula = FormulaEditorDto.create();
    } else {
      const nextFormula: FormulaEditorDto & { divisor_guard?: string[] } = {
        formula:
          spec.formula.formula !== undefined
            ? spec.formula.formula
            : field.data.formula?.formula ?? null,
        conditions:
          spec.formula.conditions !== undefined
            ? spec.formula.conditions
            : field.data.formula?.conditions
      };
      if (spec.formula.divisorGuard !== undefined) {
        nextFormula.divisor_guard = [...spec.formula.divisorGuard];
      }
      field.data.formula = nextFormula;
    }
  }
  if (spec.buttonLink) {
    ensureEditorDefaults(field, "ButtonEdit");
    field.edit.link_class_name = spec.buttonLink.linkClassName;
    field.edit.object_name = spec.buttonLink.objectName;
    field.edit.link = {
      object_id: resolveButtonLinkTargetId(mod, spec.buttonLink) ?? null,
      object_name: spec.buttonLink.objectName,
      catalogue: spec.buttonLink.catalogue ?? false,
      thumbnails: spec.buttonLink.thumbnails ?? false
    };
  }
  if (spec.comboItems) {
    const editor =
      field.edit.editor === "CheckComboBox" ? "CheckComboBox" : "ComboBox";
    ensureEditorDefaults(field, editor);
    field.edit.items_class_name = spec.comboItems.itemsClassName;
    field.edit.items = {
      items: spec.comboItems.items ?? "",
      field_name: spec.comboItems.fieldName ?? "",
      conditions: spec.comboItems.conditions ?? "",
      sort_kind: spec.comboItems.sortKind ?? "lsFieldASC",
      sql: spec.comboItems.sql ?? ""
    };
  }
  applyFieldViewSpec(field, spec.view);
}

export function assignDefined<T extends object>(
  target: T,
  patch: Partial<T> | undefined,
  defaults: Partial<T>,
  options: { excluded?: readonly string[]; nullable?: readonly string[] } = {}
) {
  if (patch === undefined) return;
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw new Error("属性补丁必须是对象");
  }
  const schema = defaults as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    if (!Object.prototype.hasOwnProperty.call(schema, key) || options.excluded?.includes(key)) {
      throw new Error(`属性补丁不允许修改「${key}」`);
    }
    if (value === undefined) continue;
    const sample = schema[key];
    const valid = value === null
      ? sample === null || options.nullable?.includes(key)
      : typeof value === (sample === null ? "string" : typeof sample) &&
        (typeof value !== "number" || Number.isFinite(value));
    if (!valid) throw new Error(`属性「${key}」的值类型不正确`);
    (target as Record<string, unknown>)[key] = value;
  }
}

const FIELD_DATA_PATCH_DEFAULTS = { store_in_document: false, default_data: null, scale: 0, size: 0 };
const FIELD_EDIT_DEFAULTS = FieldEditPropertiesDto.createOtherUnnecessary();
const FIELD_SEARCH_DEFAULTS = FieldSearchPropertiesDto.create();
const FIELD_SEARCH_TYPES = new Set(["stNone", "stGeneral", "stAdvanced"]);

/**
 * 统一将源码 DTO 对齐的扩展字段属性（BasicInfo / Data / Edit / Search）写入 FieldInfoDto，
 * 供 add_field、update_field、update_dictionary_field 共享复用，避免重复实现。
 */
export function applyFieldExtendedProps(
  field: FieldInfoDto,
  spec: Partial<NewFieldSpec & FieldUpdatePatch>
) {
  const counts = {
    size: spec.size,
    scale: spec.scale,
    columns: spec.columns,
    rows: spec.rows,
    "dataPatch.size": spec.dataPatch?.size,
    "dataPatch.scale": spec.dataPatch?.scale,
    "editPatch.columns": spec.editPatch?.columns,
    "editPatch.rows": spec.editPatch?.rows
  };
  for (const [name, value] of Object.entries(counts)) {
    if (value !== undefined && (!Number.isInteger(value) || value < 0)) {
      throw new Error(`属性「${name}」必须为非负整数`);
    }
  }
  assignDefined(field, { disabled: spec.disabled }, { disabled: false });
  assignDefined(field.data, {
    store_in_document: spec.storeInDocument,
    default_data: spec.defaultData,
    scale: spec.scale,
    size: spec.size
  }, FIELD_DATA_PATCH_DEFAULTS);
  assignDefined(field.data, spec.dataPatch, FIELD_DATA_PATCH_DEFAULTS);
  assignDefined(field.edit, spec.editPatch, FIELD_EDIT_DEFAULTS, {
    excluded: FIELD_EDIT_PATCH_EXCLUDED,
    nullable: ["delimiter", "kind", "formats", "data_buttons"]
  });
  assignDefined(field.edit, {
    visible: spec.visible,
    enabled: spec.enabled,
    read_only: spec.readOnly,
    columns: spec.columns,
    new_line: spec.newLine,
    rows: spec.rows,
    char_case: spec.charCase,
    scroll_bars: spec.scrollBars,
    password_char: spec.passwordChar,
    edit_format: spec.editFormat,
    drop_down_list_style: spec.dropDownListStyle,
    delimiter: spec.delimiter,
    display_format: spec.displayFormat,
    nullable: spec.nullable,
    use_thousand_separator: spec.useThousandSeparator,
    alignment: spec.alignment
  }, FIELD_EDIT_DEFAULTS, { nullable: ["delimiter"] });

  if (
    spec.search !== undefined ||
    spec.searchType !== undefined ||
    spec.searchDefaultData !== undefined
  ) {
    if (!field.search) field.search = FieldSearchPropertiesDto.create();
    assignDefined(field.search, spec.search, FIELD_SEARCH_DEFAULTS);
    if (spec.searchType !== undefined) {
      if (!FIELD_SEARCH_TYPES.has(spec.searchType)) {
        throw new Error(`不支持的字段查询类型「${spec.searchType}」`);
      }
      field.search.search_type = spec.searchType;
    }
    if (spec.search?.search_type !== undefined && !FIELD_SEARCH_TYPES.has(spec.search.search_type)) {
      throw new Error(`不支持的字段查询类型「${spec.search.search_type}」`);
    }
    assignDefined(field.search, { default_data: spec.searchDefaultData }, FIELD_SEARCH_DEFAULTS);
  }
}

export function hydrateNewField(
  input: NewFieldSpec,
  mod: ModuleInfoDto | null,
  langCodes: string[]
): FieldInfoDto {
  const field = FieldInfoDto.create();
  AccountHelper.handleDefectField(field, FieldInfoDto.create());
  const name = input.name.trim();
  field.name = name;
  field.caption = (input.caption ?? name).trim();
  field.data.field_name = input.column.trim();
  field.data.type = input.fieldType ?? "Physical";
  field.data.data_type = input.dataType;
  field.data.scale = input.dataType === "dtFloat" ? 2 : 0;
  field.data.size =
    input.dataType === "dtFloat"
      ? 18
      : input.dataType === "dtString"
        ? 200
        : 0;
  applyFieldAttributes(field, {
    required: input.required,
    unique: input.unique,
    indexed: input.indexed,
    notZero: input.notZero
  });
  const editor = input.editPatch?.editor ?? input.editor ?? fieldTypes[input.dataType].editor;
  ensureEditorDefaults(field, editor);

  applyFieldExtendedProps(field, input);
  applyFieldFormulaAndControl(field, mod, {
    definition: input.definition,
    formula: input.formula,
    buttonLink: input.buttonLink,
    comboItems: input.comboItems,
    view: input.view
  });

  if (
    isFieldComputedOrVirtual(field.data.type, field.data.formula_class_name)
  ) {
    field.edit.read_only = true;
  }

  syncNodeLanguages(field, langCodes, undefined, input.translations);
  return field;
}

export function applyRuleButton(
  button: FillInfoDto["button"],
  name: string,
  caption: string | undefined,
  visible: boolean | undefined,
  embedded: boolean | undefined,
  langCodes: string[],
  translations?: Record<string, string>
) {
  const nextCaption = (caption ?? name).trim();
  button.caption = nextCaption;
  if (visible !== undefined) button.visible = visible;
  if (embedded !== undefined) button.embedded = embedded;
  syncNodeLanguages(
    { name: nextCaption, languages: button.languages },
    langCodes,
    undefined,
    translations
  );
  if (!button.languages) button.languages = {};
  button.languages["$00000804"] = translations?.["$00000804"] ?? nextCaption;
}

export function buildRuleParams(
  params: RuleParamSpec[] | undefined,
  langCodes: string[]
): FillParamsDto[] {
  return (params || []).map(p => {
    const dto = FillParamsDto.create();
    dto.name = dto.caption = p.name.trim();
    dto.data_type = p.dataType ?? "dtString";
    dto.default_data = p.defaultData ?? null;
    ensureEditorDefaults(
      { edit: dto.edit } as FieldInfoDto,
      fieldTypes[dto.data_type].editor
    );
    syncNodeLanguages(dto, langCodes);
    return dto;
  });
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function replacePathToken(
  str: string | null | undefined,
  oldToken: string,
  newToken: string,
  mode: "prefix" | "group" | "exact"
): string {
  if (!str || typeof str !== "string" || !str.includes(oldToken)) {
    return str ?? "";
  }
  const escaped = escapeRegExp(oldToken);
  if (mode === "prefix") {
    const regex = new RegExp(
      `(^|[^\\u4e00-\\u9fa5A-Za-z0-9_.￥$])${escaped}(?=\\.)|'${escaped}'`,
      "g"
    );
    return str.replace(regex, (full, prefix: string) =>
      full.startsWith("'") ? `'${newToken}'` : `${prefix}${newToken}`
    );
  }
  if (mode === "group") {
    const regex = new RegExp(
      `(^|[^\\u4e00-\\u9fa5A-Za-z0-9_.￥$])${escaped}(?=\\.|\\]|$|[^\\u4e00-\\u9fa5A-Za-z0-9_￥$])`,
      "g"
    );
    return str.replace(regex, (_full, prefix: string) => `${prefix}${newToken}`);
  }
  const regex = new RegExp(
    `(^|[^\\u4e00-\\u9fa5A-Za-z0-9_.￥$])${escaped}(?![\\u4e00-\\u9fa5A-Za-z0-9_.￥$])`,
    "g"
  );
  return str.replace(regex, (_full, prefix: string) => `${prefix}${newToken}`);
}

function visitIfConditionsTree(
  items: IfConditionsDto[] | undefined,
  fn: (item: IfConditionsDto) => void
) {
  if (!Array.isArray(items)) return;
  for (const item of items) {
    fn(item);
    visitIfConditionsTree(item.children, fn);
  }
}

export function applyCascadeRename(account: AccountDto, rename: PendingRename) {
  const { scope, oldPath, newName } = rename;
  if (scope === "fill" || scope === "link" || scope === "query") {
    const modName = rename.moduleName;
    const oldRuleName = oldPath.includes(".")
      ? oldPath.slice(oldPath.lastIndexOf(".") + 1)
      : oldPath;
    const mod = modName ? findModuleLocation(account, modName)?.module : null;
    if (!mod) return;
    const targetLinkClass: LinkType =
      scope === "fill"
        ? "DataFill"
        : scope === "link"
          ? "DataLink"
          : "DataQuery";
    for (const grp of mod.groups || []) {
      for (const f of grp.fields || []) {
        if (
          f.edit?.editor === "ButtonEdit" &&
          f.edit.link_class_name === targetLinkClass
        ) {
          const matchesId =
            rename.ruleRid && f.edit.link?.object_id === rename.ruleRid;
          const matchesName =
            f.edit.link?.object_name === oldRuleName ||
            f.edit.object_name === oldRuleName;
          if (matchesId || matchesName) {
            if (f.edit.link) f.edit.link.object_name = newName;
            f.edit.object_name = newName;
          }
        }
      }
    }
    if (scope === "fill") {
      const configs = [
        mod.advanced?.conditions_config,
        ...(mod.groups || []).map(g => g.advanced?.conditions_config)
      ];
      for (const cfg of configs) {
        for (const rule of cfg?.config?.ifElseList || []) {
          for (const exe of [
            ...(rule.matchedList || []),
            ...(rule.unmatchedList || [])
          ]) {
            if (exe.action === "fill" && exe.changeData === oldRuleName) {
              exe.changeData = newName;
            }
          }
        }
      }
    }
    return;
  }

  const mode: "prefix" | "group" | "exact" =
    scope === "module" || scope === "dictionary"
      ? "prefix"
      : scope === "group"
        ? "group"
        : "exact";

  const fullNew =
    scope === "module" || scope === "dictionary"
      ? newName
      : scope === "group"
        ? `${rename.moduleName}.${newName}`
        : rename.groupIsTable
          ? `${rename.moduleName}.${rename.groupName}.${newName}`
          : `${rename.moduleName}.${newName}`;

  const oldFieldShort =
    scope === "field" && !rename.groupIsTable && rename.moduleName
      ? `${rename.moduleName}.${oldPath.split(".").pop()}`
      : oldPath;
  const oldFieldLong =
    scope === "field" && rename.moduleName && rename.groupName
      ? `${rename.moduleName}.${rename.groupName}.${oldPath.split(".").pop()}`
      : oldPath;

  const replaceStr = (val: string | null | undefined): string => {
    if (!val) return val ?? "";
    let out = replacePathToken(val, oldFieldShort, fullNew, mode);
    if (oldFieldLong !== oldFieldShort) {
      out = replacePathToken(out, oldFieldLong, fullNew, "exact");
    }
    return out;
  };

  for (const catalog of account.catalogs || []) {
    for (const mo of catalog.modules || []) {
      if (scope === "module" && mo.title_field && mo.name === newName) {
        mo.title_field = replaceStr(mo.title_field);
      }
      if (scope === "field" && mo.name === rename.moduleName && mo.title_field) {
        const bareOld = oldPath.split(".").pop();
        if (mo.title_field === bareOld || mo.title_field === oldFieldShort) {
          mo.title_field = mo.title_field.includes(".") ? fullNew : newName;
        }
      }

      if (mo.advanced?.snapshot) {
        if (mo.advanced.snapshot.field_name) {
          mo.advanced.snapshot.field_name = replaceStr(
            mo.advanced.snapshot.field_name
          );
        }
        if (mo.advanced.snapshot.conditions) {
          mo.advanced.snapshot.conditions = replaceStr(
            mo.advanced.snapshot.conditions
          );
        }
        if (mo.advanced.snapshot.sql) {
          mo.advanced.snapshot.sql = replaceStr(mo.advanced.snapshot.sql);
        }
      }
      if (mo.advanced?.thumbnails) {
        for (const k of [
          "photo_field",
          "title",
          "footer",
          "conditions",
          "sql"
        ] as const) {
          if (mo.advanced.thumbnails[k]) {
            mo.advanced.thumbnails[k] = replaceStr(mo.advanced.thumbnails[k]);
          }
        }
      }

      const updateConditionsConfig = (
        cc: ModuleInfoDto["advanced"]["conditions_config"] | undefined
      ) => {
        for (const rule of cc?.config?.ifElseList || []) {
          if (Array.isArray(rule.triggerFields)) {
            rule.triggerFields = rule.triggerFields.map(tf => replaceStr(tf));
          }
          for (const tfData of rule.triggerFieldDatas || []) {
            if (tfData.fullName) tfData.fullName = replaceStr(tfData.fullName);
          }
          visitIfConditionsTree(rule.ifList, item => {
            if (item.dataField) item.dataField = replaceStr(item.dataField);
            if (typeof item.dataValue === "string") {
              item.dataValue = replaceStr(item.dataValue);
            }
          });
          for (const exe of [
            ...(rule.matchedList || []),
            ...(rule.unmatchedList || [])
          ]) {
            if (exe.controlData) exe.controlData = replaceStr(exe.controlData);
            if (typeof exe.changeData === "string") {
              exe.changeData = replaceStr(exe.changeData);
            }
            if (Array.isArray(exe.params)) {
              exe.params = exe.params.map(p =>
                typeof p === "string" ? replaceStr(p) : p
              );
            }
          }
        }
      };

      updateConditionsConfig(mo.advanced?.conditions_config);

      for (const g of mo.groups || []) {
        updateConditionsConfig(g.advanced?.conditions_config);
        if (
          scope === "group" &&
          mo.name === rename.moduleName &&
          g.is_table &&
          g.db?.parent_table === oldPath.split(".").pop()
        ) {
          g.db.parent_table = newName;
        }
        if (g.advanced?.snapshot) {
          if (g.advanced.snapshot.field_name) {
            g.advanced.snapshot.field_name = replaceStr(
              g.advanced.snapshot.field_name
            );
          }
          if (g.advanced.snapshot.conditions) {
            g.advanced.snapshot.conditions = replaceStr(
              g.advanced.snapshot.conditions
            );
          }
          if (g.advanced.snapshot.sql) {
            g.advanced.snapshot.sql = replaceStr(g.advanced.snapshot.sql);
          }
        }
        for (const f of g.fields || []) {
          if (
            f.data.formula &&
            f.data.type === "Physical" &&
            !["dtMemo", "dtImage", "dtUrl"].includes(f.data.data_type)
          ) {
            if (f.data.formula.formula) {
              f.data.formula.formula = replaceStr(f.data.formula.formula);
            }
            if (f.data.formula.conditions) {
              f.data.formula.conditions = replaceStr(f.data.formula.conditions);
            }
            const guard = (
              f.data.formula as FormulaEditorDto & { divisor_guard?: string[] }
            ).divisor_guard;
            if (Array.isArray(guard)) {
              (
                f.data.formula as FormulaEditorDto & { divisor_guard?: string[] }
              ).divisor_guard = guard.map(item => replaceStr(item));
            }
          }
          if (f.data.type === "Temporary" && f.data.definition) {
            f.data.definition = replaceStr(f.data.definition);
          }
          if (f.view?.foot_calculation_formula?.formula) {
            f.view.foot_calculation_formula.formula = replaceStr(
              f.view.foot_calculation_formula.formula
            );
          }
          if (f.edit?.items_class_name && f.edit.items) {
            if (f.edit.items.field_name) {
              f.edit.items.field_name = replaceStr(f.edit.items.field_name);
            }
            if (f.edit.items.conditions) {
              f.edit.items.conditions = replaceStr(f.edit.items.conditions);
            }
            if (f.edit.items.sql) {
              f.edit.items.sql = replaceStr(f.edit.items.sql);
            }
          }
          if (
            f.edit?.editor === "ButtonEdit" &&
            (f.edit.link_class_name === "Module" ||
              f.edit.link_class_name === "Dictionary")
          ) {
            if (f.edit.link?.object_name) {
              f.edit.link.object_name = replaceStr(f.edit.link.object_name);
            }
            if (f.edit.object_name) {
              f.edit.object_name = replaceStr(f.edit.object_name);
            }
          }
        }
      }

      for (const fill of mo.Fills || []) {
        if (fill.properties_class_name === "None") continue;
        for (const out of fill.properties?.output || []) {
          if (out.dest_field) out.dest_field = replaceStr(out.dest_field);
          if (out.source_field) out.source_field = replaceStr(out.source_field);
          if (out.join_conditions) {
            out.join_conditions = replaceStr(out.join_conditions);
          }
        }
        if (fill.properties?.conditions) {
          fill.properties.conditions = replaceStr(fill.properties.conditions);
        }
        if (fill.properties?.sql) {
          fill.properties.sql = replaceStr(fill.properties.sql);
        }
      }

      for (const query of mo.Queries || []) {
        if (query.properties_class_name === "None") continue;
        if (
          scope === "module" &&
          query.properties?.data_link?.module === oldPath
        ) {
          query.properties.data_link.module = newName;
        }
        for (const out of query.properties?.output || []) {
          if (out.field_name) out.field_name = replaceStr(out.field_name);
          if (out.join_conditions) {
            out.join_conditions = replaceStr(out.join_conditions);
          }
        }
        if (query.properties?.conditions) {
          query.properties.conditions = replaceStr(query.properties.conditions);
        }
        if (query.properties?.sql) {
          query.properties.sql = replaceStr(query.properties.sql);
        }
      }

      for (const link of mo.Links || []) {
        if (link.properties_class_name === "None") continue;
        if (scope === "module" && link.properties?.module === oldPath) {
          link.properties.module = newName;
        }
        if (link.properties?.conditions) {
          link.properties.conditions = replaceStr(link.properties.conditions);
        }
        if (link.properties?.sql) {
          link.properties.sql = replaceStr(link.properties.sql);
        }
      }
    }
  }
}

function shouldTrimTarget(
  targets: TrimIssueTarget[] | undefined,
  majorKey: MajorCategoryType,
  path: string,
  value: string
): boolean {
  if (!targets || !targets.length) return true;
  return targets.some(
    t => t.majorKey === majorKey && t.path === path && t.value === value
  );
}

/**
 * 清理账套校验中报出的「值含有空字符」问题，并收集需级联改名的对象列表
 */
export function trimVerifyWhitespace(
  account: AccountDto,
  targets: TrimIssueTarget[] | undefined,
  pendingRenames: PendingRename[]
): number {
  let fixedCount = 0;
  const trimProp = (
    obj: Record<string, any> | null | undefined,
    prop: string,
    majorKey: MajorCategoryType,
    path: string,
    renameMeta?: Omit<PendingRename, "newName">
  ) => {
    if (!obj || typeof obj[prop] !== "string") return;
    const rawVal = obj[prop];
    const trimmed = rawVal.trim();
    if (trimmed === rawVal || !trimmed) return;
    if (!shouldTrimTarget(targets, majorKey, path, rawVal)) return;
    obj[prop] = trimmed;
    fixedCount++;
    if (renameMeta) {
      pendingRenames.push({
        ...renameMeta,
        newName: trimmed
      });
    }
  };

  for (const dict of account.dictionaries || []) {
    const origDictName = dict.name;
    trimProp(dict, "name", "dictionaries", "业务字典", {
      scope: "dictionary",
      oldPath: origDictName
    });
    trimProp(dict, "table_name", "dictionaries", "业务字典");
    for (const f of dict.fields || []) {
      trimProp(f, "name", "dictionaries", `${origDictName}.${f.name}`);
      trimProp(f.data, "field_name", "dictionaries", `${origDictName}.${f.name}`);
    }
  }

  for (const catalog of account.catalogs || []) {
    trimProp(catalog, "name", "space", "文件夹");
    for (const mod of catalog.modules || []) {
      const origModName = mod.name;
      trimProp(mod, "name", "space", origModName, {
        scope: "module",
        oldPath: origModName
      });
      trimProp(mod, "table_name", "space", origModName);
      for (const group of mod.groups || []) {
        const origGroupName = group.name;
        const gPath = `${origModName}.${origGroupName}`;
        trimProp(group, "name", "space", `${catalog.name}.${gPath}`, {
          scope: "group",
          oldPath: gPath,
          moduleName: mod.name
        });
        if (group.is_table) {
          trimProp(
            group.db,
            "table_name",
            "space",
            `${catalog.name}.${gPath}`
          );
        }
        for (const field of group.fields || []) {
          const fPath = `${origModName}.${origGroupName}.${field.name}`;
          trimProp(field, "name", "space", fPath, {
            scope: "field",
            oldPath: group.is_table
              ? `${mod.name}.${group.name}.${field.name}`
              : `${mod.name}.${field.name}`,
            moduleName: mod.name,
            groupIsTable: group.is_table,
            groupName: group.name
          });
          trimProp(field.data, "field_name", "space", fPath);
        }
      }
      for (const fill of mod.Fills || []) {
        trimProp(fill, "name", "space", `${origModName}.${fill.name}`, {
          scope: "fill",
          oldPath: `${mod.name}.${fill.name}`,
          moduleName: mod.name,
          ruleRid: fill.rid
        });
      }
      for (const link of mod.Links || []) {
        trimProp(link, "name", "space", `${origModName}.${link.name}`, {
          scope: "link",
          oldPath: `${mod.name}.${link.name}`,
          moduleName: mod.name,
          ruleRid: link.rid
        });
      }
      for (const query of mod.Queries || []) {
        trimProp(query, "name", "space", `${origModName}.${query.name}`, {
          scope: "query",
          oldPath: `${mod.name}.${query.name}`,
          moduleName: mod.name,
          ruleRid: query.rid
        });
      }
    }
  }

  for (const perm of account.permissions || []) {
    trimProp(perm, "name", "permission", "权限");
  }
  for (const res of account.language_resources || []) {
    trimProp(res, "name", "language", "语言资源");
  }

  return fixedCount;
}

function extractBracketFieldRefs(expr: string | null | undefined): string[] {
  if (!expr || typeof expr !== "string") return [];
  const refs: string[] = [];
  for (const match of expr.matchAll(BRACKET_REF_RE)) {
    const inner = match[1]?.trim();
    if (inner && inner.includes(".")) refs.push(inner);
  }
  return refs;
}

export function findCircularFormulaNodes(account: AccountDto): Set<string> {
  const graph = new Map<string, string[]>();
  const pathAliases = new Map<string, string>();

  for (const catalog of account.catalogs || []) {
    for (const mod of catalog.modules || []) {
      for (const group of mod.groups || []) {
        for (const field of group.fields || []) {
          const canonical = group.is_table
            ? `${mod.name}.${group.name}.${field.name}`
            : `${mod.name}.${field.name}`;
          pathAliases.set(canonical, canonical);
          if (!group.is_table) {
            pathAliases.set(`${mod.name}.${group.name}.${field.name}`, canonical);
          }
          const deps = new Set<string>();
          if (field.data?.formula_class_name === "CalcField") {
            for (const ref of extractBracketFieldRefs(field.data.formula?.formula)) {
              deps.add(ref);
            }
            const guard = (
              field.data.formula as FormulaEditorDto & { divisor_guard?: string[] }
            )?.divisor_guard;
            for (const g of guard || []) {
              if (g.includes(".")) deps.add(g);
            }
          } else if (field.data?.formula_class_name === "StatisticField") {
            for (const ref of extractBracketFieldRefs(field.data.formula?.formula)) {
              deps.add(ref);
            }
            for (const ref of extractBracketFieldRefs(
              field.data.formula?.conditions
            )) {
              deps.add(ref);
            }
          }
          if (field.data?.type === "Temporary" && field.data.definition) {
            for (const ref of extractBracketFieldRefs(field.data.definition)) {
              deps.add(ref);
            }
          }
          graph.set(canonical, [...deps]);
        }
      }
    }
  }

  const state = new Map<string, 0 | 1 | 2>();
  const cyclic = new Set<string>();
  const stack: string[] = [];

  const dfs = (node: string) => {
    state.set(node, 1);
    stack.push(node);
    for (const rawDep of graph.get(node) || []) {
      const target = pathAliases.get(rawDep) ?? rawDep;
      if (!graph.has(target)) continue;
      const st = state.get(target) ?? 0;
      if (st === 1) {
        const start = stack.indexOf(target);
        for (let i = start >= 0 ? start : 0; i < stack.length; i++) {
          cyclic.add(stack[i]);
        }
        cyclic.add(target);
      } else if (st === 0) {
        dfs(target);
      }
    }
    stack.pop();
    state.set(node, 2);
  };

  for (const node of graph.keys()) {
    if ((state.get(node) ?? 0) === 0) {
      dfs(node);
    }
  }
  return cyclic;
}

export function validateFieldConfiguration(
  actionIndex: number,
  action: AgentAction,
  targetPath: string,
  data: Pick<DataPropertiesDto, "data_type" | "type" | "formula_class_name">,
  spec: FieldUpdatePatch,
  currentEditor?: DataEditType
): PreflightBlockedItem | null {
  const invalidObject = (["formula", "buttonLink", "comboItems"] as const).find(
    key => spec[key] !== undefined && !isPlainObject(spec[key])
  );
  if (invalidObject) {
    return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
      `属性「${invalidObject}」必须为普通对象`, "请传入 JSON 对象或省略该属性");
  }
  const dataType = spec.dataType === undefined ? data.data_type : spec.dataType;
  const allowed = Object.prototype.hasOwnProperty.call(VALID_EDITORS_BY_TYPE, dataType)
    ? VALID_EDITORS_BY_TYPE[dataType]
    : undefined;
  if (spec.buttonLink && spec.comboItems) {
    return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
      "同一个字段不能同时设置按钮关联和下拉选项控件", "请根据字段用途保留其中一种控件");
  }
  if (spec.fieldType !== undefined && spec.fieldType !== "Physical" && spec.fieldType !== "Temporary") {
    return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
      "字段类别不受支持", "请选择 Physical 或 Temporary");
  }
  if (spec.formula && !["None", "CalcField", "StatisticField"].includes(spec.formula.formulaClassName)) {
    return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
      "字段公式类型不受支持", "请选择 None、CalcField 或 StatisticField");
  }
  if (spec.buttonLink) {
    const linkClasses = ["Dictionary", "Module", "DataFill", "DataLink", "DataQuery"];
    if (!linkClasses.includes(spec.buttonLink.linkClassName)) {
      return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
        "字段按钮关联类型不受支持", `请选择 ${linkClasses.join("、")}`);
    }
    if (typeof spec.buttonLink.objectName !== "string") {
      return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
        "字段按钮关联目标必须为字符串", "请填写 buttonLink.objectName");
    }
  }
  if (spec.comboItems && !["None", "Strings", "Expression", "SQLScript"].includes(spec.comboItems.itemsClassName)) {
    return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
      "字段下拉选项类型不受支持", "请选择 None、Strings、Expression 或 SQLScript");
  }

  const nestedEditor = spec.editPatch?.editor;
  if (spec.editor !== undefined && nestedEditor !== undefined && spec.editor !== nestedEditor) {
    return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
      "editor 和 editPatch.editor 设置冲突", "请只设置其中一个，或让两处控件一致");
  }
  const explicitEditor = nestedEditor ?? spec.editor;
  if (spec.buttonLink && explicitEditor !== undefined && explicitEditor !== "ButtonEdit") {
    return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
      "按钮关联与显式控件设置冲突", "请使用 ButtonEdit 或省略 editor");
  }
  if (spec.comboItems && explicitEditor !== undefined && explicitEditor !== "ComboBox" && explicitEditor !== "CheckComboBox") {
    return makeBlock(actionIndex, action, "INVALID_CONTRACT", targetPath,
      "下拉选项与显式控件设置冲突", "请使用 ComboBox、CheckComboBox 或省略 editor");
  }

  const editor = explicitEditor ?? currentEditor;
  const requestedEditors: Array<DataEditType | undefined> = [
    spec.editor,
    nestedEditor,
    spec.buttonLink ? "ButtonEdit" : undefined,
    spec.comboItems ? (editor === "CheckComboBox" ? "CheckComboBox" : "ComboBox") : undefined
  ];
  const invalidEditor = requestedEditors.find(value => value !== undefined && !allowed?.includes(value));
  if (invalidEditor !== undefined || (!allowed && spec.dataType !== undefined)) {
    return makeBlock(actionIndex, action, "INVALID_EDITOR_FOR_TYPE", targetPath,
      `控件「${invalidEditor ?? "未知"}」与数据类型「${dataType}」不兼容`,
      allowed ? `允许的控件为：${allowed.join("、")}` : "请提供受支持的数据类型");
  }

  const fieldType = spec.fieldType ?? data.type;
  const formulaClass = spec.formula?.formulaClassName ?? data.formula_class_name;
  if (isFieldComputedOrVirtual(fieldType, formulaClass) &&
      (spec.readOnly === false || spec.editPatch?.read_only === false)) {
    return makeBlock(actionIndex, action, "READONLY_FORMULA_OVERRIDE", targetPath,
      `公式计算/汇总/虚拟字段「${targetPath}」必须保持只读，禁止设为可手填`,
      "建议保留计算字段只读，另建人工调整字段并通过公式引用叠加");
  }
  return null;
}

export function validateNewFieldSpec(
  actionIndex: number,
  action: AgentAction,
  targetPath: string,
  mod: ModuleInfoDto | null,
  group: GroupInfoDto | null,
  spec: NewFieldSpec,
  isDictionary = false
): PreflightBlockedItem | null {
  const name = spec.name?.trim();
  const column = spec.column?.trim();
  if (!name) {
    return makeBlock(
      actionIndex,
      action,
      "INVALID_CONTRACT",
      targetPath,
      "字段显示名不能为空",
      "请提供有效的中文或业务字段名称"
    );
  }
  if (!column || !IDENTIFIER_RE.test(column)) {
    return makeBlock(
      actionIndex,
      action,
      "INVALID_CONTRACT",
      targetPath,
      `字段英文编码「${spec.column}」不合法`,
      "请使用字母或下划线开头的 1~64 位英文数字下划线标识符"
    );
  }
  if (!isDictionary && group) {
    const reserved = group.is_table
      ? GROUP_SYSTEM_FIELD_SET
      : MODULE_SYSTEM_FIELD_SET;
    if (reserved.has(name) || reserved.has(column)) {
      return makeBlock(
        actionIndex,
        action,
        "SYSTEM_FIELD_CONFLICT",
        targetPath,
        `「${name}」/「${column}」命中系统保留字段，禁止新建同名业务字段`,
        "请更换业务字段名或直接引用系统保留字段"
      );
    }
    if (mod) {
      if (hasFieldNameConflict(mod, group, name)) {
        return makeBlock(
          actionIndex,
          action,
          "DUPLICATE_NAME_OR_TABLE",
          targetPath,
          `字段路径「${targetPath}」已存在`,
          "请修改字段名称，或改用更新字段指令"
        );
      }
      if (hasColumnNameConflict(mod, group, column)) {
        return makeBlock(
          actionIndex,
          action,
          "DUPLICATE_NAME_OR_TABLE",
          targetPath,
          `同一物理表中字段编码「${column}」已存在`,
          "请更换不重复的物理字段编码（field_name）"
        );
      }
    }
  }
  return validateFieldConfiguration(actionIndex, action, targetPath, {
    data_type: spec.dataType,
    type: "Physical",
    formula_class_name: "None"
  }, spec);
}

export function collectRuleReferencesToTarget(
  lineage: AccountLineageIndex,
  targetPath: string,
  shortPath?: string
) {
  return lineage.edges.filter(
    e =>
      e.ownerLabel !== targetPath &&
      (e.targetPath === targetPath || (shortPath && e.targetPath === shortPath))
  );
}

export function buildGroupFromSpec(
  mod: ModuleInfoDto,
  grpSpec: GroupInputSpec,
  actionIndex: number,
  action: AgentAction,
  usedTables: Set<string>,
  langCodes: string[],
  subIdxRef: { value: number },
  touchedPaths: Set<string>,
  touchedFormulaPaths: Set<string>
): GroupInfoDto {
  const gName = grpSpec.name.trim();
  const gPath = `${mod.name}.${gName}`;
  if (!gName || mod.groups.some(g => g.name === gName)) {
    throw new PreflightBlockError(
      makeBlock(
        actionIndex,
        action,
        "DUPLICATE_NAME_OR_TABLE",
        gPath,
        `字段集「${gPath}」名称为空或已存在`,
        "请使用不重复的字段集名称"
      )
    );
  }
  const grp = GroupInfoDto.create();
  grp.name = gName;
  grp.caption = (grpSpec.caption ?? gName).trim();
  grp.is_table = grpSpec.isTable;
  if (grp.is_table) {
    const subTable =
      grpSpec.tableName?.trim() ||
      `${mod.table_name.slice(0, 58)}_D${subIdxRef.value++}`;
    if (!IDENTIFIER_RE.test(subTable)) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "INVALID_CONTRACT",
          gPath,
          `子表物理表名「${subTable}」不合法`,
          "请提供英文数字下划线表名"
        )
      );
    }
    if (usedTables.has(subTable.toLowerCase())) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "DUPLICATE_NAME_OR_TABLE",
          gPath,
          `子表数据库表名「${subTable}」已存在`,
          "请更换全局唯一的子表物理表名"
        )
      );
    }
    usedTables.add(subTable.toLowerCase());
    grp.db.table_name = subTable;
    (grp.db as any).table_view_name = `V_${subTable}`;
  }
  syncNodeLanguages(grp, langCodes, undefined, grpSpec.translations);

  for (const fSpec of grpSpec.fields || []) {
    const fPath = grp.is_table
      ? `${mod.name}.${grp.name}.${fSpec.name}`
      : `${mod.name}.${fSpec.name}`;
    const block = validateNewFieldSpec(
      actionIndex,
      action,
      fPath,
      mod,
      grp,
      fSpec
    );
    if (block) throw new PreflightBlockError(block);
    const f = hydrateNewField(fSpec, mod, langCodes);
    grp.fields.push(f);
    touchedPaths.add(fPath);
    if (isFieldComputedOrVirtual(f.data.type, f.data.formula_class_name)) {
      touchedFormulaPaths.add(fPath);
    }
  }
  return grp;
}

export function deleteModuleRule(
  next: AccountDto,
  actionIndex: number,
  action: AgentAction,
  lineage: AccountLineageIndex,
  moduleName: string,
  ruleKind: "fill" | "link" | "query",
  ruleName: string,
  force: boolean | undefined,
  touchedModules: Set<string>,
  touchedPaths: Set<string>
): string {
  const loc = findModuleLocation(next, moduleName);
  const label =
    ruleKind === "fill" ? "填充规则" : ruleKind === "link" ? "链接" : "查询";
  const list =
    ruleKind === "fill"
      ? loc?.module.Fills
      : ruleKind === "link"
        ? loc?.module.Links
        : loc?.module.Queries;
  const idx = list?.findIndex(item => item.name === ruleName) ?? -1;
  if (!loc || !list || idx < 0) {
    throw new PreflightBlockError(
      makeBlock(
        actionIndex,
        action,
        "TARGET_NOT_FOUND",
        `${moduleName}.${ruleName}`,
        `未找到${label}「${moduleName}.${ruleName}」`,
        `请确认${label}名称`
      )
    );
  }
  if (!force) {
    const refs = lineage.edges.filter(
      e =>
        e.ownerModule === moduleName &&
        (e.kind === "ButtonEdit" ||
          (ruleKind === "fill" && e.kind === "ConditionsConfig")) &&
        e.targetPath === `${moduleName}.${ruleName}`
    );
    if (refs.length) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "STRONG_DEPENDENCY_DELETE",
          `${moduleName}.${ruleName}`,
          `删除拦截：${label}「${ruleName}」仍被「${refs[0].ownerLabel}」绑定使用`,
          "请先解绑字段或条件响应器中的关联引用后再删除",
          [moduleName]
        )
      );
    }
  }
  list.splice(idx, 1);
  touchedModules.add(moduleName);
  touchedPaths.add(`${moduleName}.${ruleName}`);
  return `已删除${label}「${moduleName}.${ruleName}」`;
}

/**
 * 在目标账套副本中将单个模块还原到 recordBefore 中的状态（新增的模块则移除）
 */
export function patchModuleFromSnapshot(
  targetAccount: AccountDto,
  recordBefore: AccountDto,
  moduleName: string
): boolean {
  const prevLoc = findModuleLocation(recordBefore, moduleName);
  const curLoc = findModuleLocation(targetAccount, moduleName);
  if (!prevLoc && !curLoc) return false;

  if (!prevLoc && curLoc) {
    curLoc.catalog.modules.splice(curLoc.moduleIndex, 1);
    if (
      curLoc.catalog.modules.length === 0 &&
      !(recordBefore.catalogs || []).some(c => c.name === curLoc.catalog.name)
    ) {
      targetAccount.catalogs.splice(curLoc.catalogIndex, 1);
    }
  } else if (prevLoc && curLoc) {
    curLoc.catalog.modules[curLoc.moduleIndex] = klona(prevLoc.module);
  } else if (prevLoc && !curLoc) {
    let targetCatalog = (targetAccount.catalogs || []).find(
      c => c.name === prevLoc.catalog.name
    );
    if (!targetCatalog) {
      targetCatalog = klona(prevLoc.catalog);
      targetCatalog.modules = [];
      targetAccount.catalogs.push(targetCatalog);
    }
    targetCatalog.modules.push(klona(prevLoc.module));
  }
  return true;
}
