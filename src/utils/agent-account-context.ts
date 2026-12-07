/* 将当前账套整理为模型可读的结构摘要、命中对象详情、静态基线及增量。 */
import { toRaw } from "vue";
import type { AccountDto, DictionariesInfoDto, FieldInfoDto, IfConditionsDto, ModuleInfoDto } from "@/model/account-model";
import { findMatchedDictionaries, findMatchedModules } from "@/utils/agent-account-matching";
import { buildAccountLineage } from "@/utils/agent-lineage";

export interface PromptModuleFieldDetail {
  name: string;
  column: string;
  caption?: string;
  dataType?: string;
  fieldType?: string;
  required?: boolean;
  unique?: boolean;
  indexed?: boolean;
  notZero?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  visible?: boolean;
  enabled?: boolean;
  editor?: string;
  columns?: number;
  newLine?: boolean;
  rows?: number;
  charCase?: string;
  alignment?: string;
  editFormat?: string;
  displayFormat?: string;
  nullable?: boolean;
  useThousandSeparator?: boolean;
  searchType?: string;
  searchDefaultData?: string;
  scale?: number;
  size?: number;
  defaultData?: string;
  storeInDocument?: boolean;
  formulaClass?: string | null;
  formula?: string | null;
  formulaConditions?: string | null;
  linkClassName?: string | null;
  linkObject?: string | null;
  comboItems?: {
    itemsClassName: string;
    items?: string | null;
    fieldName?: string | null;
    conditions?: string | null;
    sql?: string | null;
  };
  view?: {
    width?: number;
    fixed?: boolean;
    summary?: string;
    sortKind?: string;
    hint?: string;
    showInGridList?: string[];
    footFormula?: string | null;
  };
  translations?: Record<string, string>;
}

export interface PromptRuleFillSummary {
  name: string;
  disabled?: boolean;
  mode: string;
  outputs?: string[];
  totalOutputs?: number;
  outputsTruncated?: boolean;
  outputDetails?: Array<Record<string, unknown>>;
  params?: Array<{ name: string; dataType: string; defaultData?: string | null }>;
  conditions?: string;
  sql?: string;
}

export interface PromptRuleLinkSummary {
  name: string;
  disabled?: boolean;
  targetModule?: string;
  fieldName?: string;
  conditions?: string;
  sql?: string;
}

export interface PromptRuleQuerySummary {
  name: string;
  disabled?: boolean;
  targetModule?: string;
  targetFieldName?: string;
  outputs?: string[];
  totalOutputs?: number;
  outputsTruncated?: boolean;
  outputDetails?: Array<Record<string, unknown>>;
  params?: Array<{ name: string; dataType: string; defaultData?: string | null }>;
  conditions?: string;
  sql?: string;
}

export interface PromptConditionRuleSummary {
  name: string;
  group?: string;
  mode?: string | null;
  trigger: string[];
  triggerFields?: string[];
  ifExpr?: string;
  actions?: string[];
  unmatchedActions?: string[];
}

export interface PromptModuleDetail {
  name: string;
  table: string;
  disabled: boolean;
  caption?: string;
  titleField?: string;
  advanceSearch?: boolean;
  userDefine?: boolean;
  viewSql?: string;
  encryption?: string;
  behavior?: Record<string, boolean>;
  translations?: Record<string, string>;
  groups: Array<{
    name: string;
    isTable: boolean;
    disabled: boolean;
    caption?: string;
    visible?: boolean;
    enabled?: boolean;
    readOnly?: boolean;
    expanded?: boolean;
    columns?: number;
    searchable?: boolean;
    showInParent?: boolean;
    labelPosition?: string;
    mode?: string;
    autoWidth?: boolean;
    height?: number;
    tableName?: string;
    translations?: Record<string, string>;
    totalFieldCount?: number;
    fieldsTruncated?: boolean;
    fields: PromptModuleFieldDetail[];
  }>;
  fills?: PromptRuleFillSummary[];
  links?: PromptRuleLinkSummary[];
  queries?: PromptRuleQuerySummary[];
  conditionRules?: PromptConditionRuleSummary[];
}

export interface PromptDictionaryDetail {
  name: string;
  table: string;
  disabled: boolean;
  caption?: string;
  translations?: Record<string, string>;
  totalFieldCount?: number;
  fieldsTruncated?: boolean;
  fields: PromptModuleFieldDetail[];
}

export interface StaticPromptCatalogSummary {
  name: string;
  disabled?: boolean;
  moduleCount: number;
}

export interface StaticPromptDictionarySummary {
  name: string;
  table: string;
  disabled?: boolean;
  fieldCount: number;
  disabledFields?: string[];
}

export interface StaticPromptModuleGroupSummary {
  name: string;
  isTable: boolean;
  disabled: boolean;
  fieldCount: number;
}

export interface StaticPromptModuleSummary {
  catalog: string;
  name: string;
  table: string;
  disabled: boolean;
  groups: StaticPromptModuleGroupSummary[];
}

export interface StaticPromptIndex {
  accountName: string;
  enabledLanguages: string[];
  catalogs?: StaticPromptCatalogSummary[];
  dictionaries: StaticPromptDictionarySummary[];
  modulesSummary: StaticPromptModuleSummary[];
}

export interface StaticIndexDelta {
  addedLanguages?: string[];
  removedLanguages?: string[];
  addedCatalogs?: StaticPromptCatalogSummary[];
  removedCatalogs?: string[];
  updatedCatalogs?: StaticPromptCatalogSummary[];
  addedDictionaries?: StaticPromptDictionarySummary[];
  removedDictionaries?: string[];
  updatedDictionaries?: Array<{
    name: string;
    table?: string;
    disabled?: boolean;
    fieldCount?: number;
    disabledFields?: string[];
  }>;
  addedModules?: StaticPromptModuleSummary[];
  removedModules?: Array<{ catalog: string; name: string; table: string }>;
  updatedModules?: Array<{
    name: string;
    catalog?: string;
    table?: string;
    disabled?: boolean;
    addedGroups?: StaticPromptModuleGroupSummary[];
    removedGroups?: string[];
    updatedGroups?: Array<{
      name: string;
      isTable?: boolean;
      disabled?: boolean;
      fieldCount?: number;
    }>;
  }>;
}

export interface AccountPromptContext extends StaticPromptIndex {
  currentModule: PromptModuleDetail | null;
  matchedModules: PromptModuleDetail[];
  matchedDictionaries?: PromptDictionaryDetail[];
  selection: { name: string; type: string } | null;
  staticBaseline?: StaticPromptIndex;
  staticDelta?: StaticIndexDelta | null;
}

function compactTranslations(
  langs: unknown
): Record<string, string> | undefined {
  if (!langs || typeof langs !== "object") return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(langs as Record<string, unknown>)) {
    if (typeof v === "string" && v.trim()) out[k] = v.trim();
  }
  return Object.keys(out).length ? out : undefined;
}

function serializeFieldSparse(
  f: FieldInfoDto,
  full = false
): PromptModuleFieldDetail {
  const data = f.data;
  const edit = f.edit;
  const view = f.view;
  const search = f.search;
  const attrs = data?.attributesList || [];
  const dataType = data?.data_type || "dtString";
  const fieldType = data?.type || "Physical";
  const editor = edit?.editor || "TextEdit";

  const out: PromptModuleFieldDetail = {
    name: f.name,
    column: data?.field_name || ""
  };
  if (f.caption && f.caption !== f.name) out.caption = f.caption;
  if (dataType !== "dtString") out.dataType = dataType;
  if (fieldType !== "Physical") out.fieldType = fieldType;
  if (attrs.includes("faNotNull")) out.required = true;
  if (attrs.includes("faDistinct")) out.unique = true;
  if (attrs.includes("faIndex")) out.indexed = true;
  if (attrs.includes("faNotZero")) out.notZero = true;
  if (f.disabled) out.disabled = true;
  if (edit?.read_only) out.readOnly = true;
  if (edit?.visible === false) out.visible = false;
  if (edit?.enabled === false) out.enabled = false;
  if (editor !== "TextEdit") out.editor = editor;
  if (edit?.columns !== undefined && edit.columns !== 1) out.columns = edit.columns;
  if (edit?.new_line) out.newLine = true;
  if (edit?.rows !== undefined && edit.rows > 1) out.rows = edit.rows;
  if (edit?.char_case && edit.char_case !== "ecNormal") out.charCase = edit.char_case;
  if (edit?.alignment && edit.alignment !== "taLeftJustify") {
    out.alignment = edit.alignment;
  }
  if (edit?.edit_format) out.editFormat = edit.edit_format;
  if (edit?.display_format) out.displayFormat = edit.display_format;
  if (edit?.nullable === false) out.nullable = false;
  if (edit?.use_thousand_separator) out.useThousandSeparator = true;
  if (search?.search_type && search.search_type !== "stNone") {
    out.searchType = search.search_type;
  }
  if (search?.default_data) out.searchDefaultData = search.default_data;
  if (
    data?.scale !== undefined &&
    data.scale > 0 &&
    (dataType === "dtFloat" || data.scale !== 2)
  ) {
    out.scale = data.scale;
  }
  if (
    data?.size !== undefined &&
    data.size > 0 &&
    (dataType !== "dtString" || data.size !== 50)
  ) {
    out.size = data.size;
  }
  if (data?.default_data !== null && data?.default_data !== undefined && data.default_data !== "") {
    out.defaultData = data.default_data;
  }
  if (data?.store_in_document) out.storeInDocument = true;

  if (data?.formula_class_name && data.formula_class_name !== "None") {
    out.formulaClass = data.formula_class_name;
    out.formula = data.formula?.formula || null;
    if (data.formula?.conditions) out.formulaConditions = data.formula.conditions;
  } else if (data?.type === "Temporary" && data.definition) {
    out.formula = data.definition;
  }

  if (edit?.link?.object_name || edit?.link_class_name) {
    if (edit.link_class_name) out.linkClassName = edit.link_class_name;
    if (edit.link?.object_name) out.linkObject = edit.link.object_name;
  }

  if (edit?.items_class_name && edit.items_class_name !== "None") {
    const rawSql = edit.items?.sql || "";
    const rawCond = edit.items?.conditions || "";
    out.comboItems = {
      itemsClassName: edit.items_class_name,
      ...(edit.items?.items
        ? {
            items:
              full || edit.items.items.length <= 400
                ? edit.items.items
                : `${edit.items.items.slice(0, 400)}...(已截断，完整共${edit.items.items.length}字)`
          }
        : {}),
      ...(edit.items?.field_name ? { fieldName: edit.items.field_name } : {}),
      ...(rawCond ? { conditions: formatSqlExcerpt(rawCond, full, 200) } : {}),
      ...(rawSql ? { sql: formatSqlExcerpt(rawSql, full, 400) } : {})
    };
  }

  if (view) {
    const viewPatch: PromptModuleFieldDetail["view"] = {};
    if (view.width !== undefined && view.width !== 80) viewPatch.width = view.width;
    if (view.fixed) viewPatch.fixed = true;
    if (view.summary && view.summary !== "skNone") viewPatch.summary = view.summary;
    if (view.sort_kind && view.sort_kind !== "fsNone") viewPatch.sortKind = view.sort_kind;
    if (view.hint) viewPatch.hint = view.hint;
    if (
      view.ShowInGridList?.length &&
      view.ShowInGridList.length !== 4
    ) {
      viewPatch.showInGridList = view.ShowInGridList;
    }
    if (
      view.foot_calculation_formula_class_name &&
      view.foot_calculation_formula_class_name !== "None"
    ) {
      viewPatch.footFormula = view.foot_calculation_formula?.formula || null;
    }
    if (Object.keys(viewPatch).length) out.view = viewPatch;
  }

  const translations = compactTranslations(f.languages);
  if (translations) out.translations = translations;
  return out;
}

function summarizeIfList(ifList: IfConditionsDto[] | undefined): string | undefined {
  if (!ifList?.length) return undefined;
  return ifList
    .map(c => `${c.dataField || "?"} ${c.logicalSymbol || "="} ${c.dataValue ?? ""}`)
    .join(" && ");
}

function formatSqlExcerpt(text: string, full: boolean, limit: number): string {
  if (full || text.length <= limit) return text;
  return `${text.slice(0, limit)}...(已截断，完整共${text.length}字，改写前请调 get_module_detail)`;
}

export function serializeDictionaryDetail(
  dict: DictionariesInfoDto,
  options?: { full?: boolean }
): PromptDictionaryDetail {
  const full = Boolean(options?.full);
  const translations = compactTranslations(dict.languages);
  const allFields = dict.fields || [];
  const truncated = !full && allFields.length > 150;
  const fieldList = truncated ? allFields.slice(0, 150) : allFields;
  return {
    name: dict.name,
    table: dict.table_name,
    disabled: Boolean(dict.disabled),
    ...(dict.caption && dict.caption !== dict.name ? { caption: dict.caption } : {}),
    ...(translations ? { translations } : {}),
    ...(truncated
      ? { totalFieldCount: allFields.length, fieldsTruncated: true }
      : {}),
    fields: fieldList.map(f => serializeFieldSparse(f, full))
  };
}

export function serializeModuleDetail(
  mod: ModuleInfoDto,
  options?: { full?: boolean }
): PromptModuleDetail {
  const full = Boolean(options?.full);
  const modTrans = compactTranslations(mod.languages);
  const behaviorDiff: Record<string, boolean> = {};
  if (mod.behavior) {
    if (mod.behavior.archive) behaviorDiff.archive = true;
    if (mod.behavior.attachment === false) behaviorDiff.attachment = false;
    if (mod.behavior.catalogue) behaviorDiff.catalogue = true;
    if (mod.behavior.reminder === false) behaviorDiff.reminder = false;
    if (mod.behavior.tags) behaviorDiff.tags = true;
    if (mod.behavior.module_tags) behaviorDiff.module_tags = true;
  }

  const fills: PromptRuleFillSummary[] = (mod.Fills || []).map(f => {
    const rawOut = f.properties?.output || [];
    const outputsTruncated = !full && rawOut.length > 12;
    const shownOut = outputsTruncated ? rawOut.slice(0, 12) : rawOut;
    const outputs = shownOut.map(
      o => `${o.source_field || "?"}->${o.dest_field || "?"}`
    );
    const outputDetails = full
      ? rawOut
          .map(o => {
            const extra: Record<string, unknown> = {
              sourceField: o.source_field || "",
              destField: o.dest_field || ""
            };
            if (o.join_conditions) extra.joinConditions = o.join_conditions;
            if (o.sort_kind) extra.sortKind = o.sort_kind;
            if (o.summary) extra.summary = o.summary;
            if (o.data_type) extra.dataType = o.data_type;
            if (o.visible === false) extra.visible = false;
            if (o.searchable === false) extra.searchable = false;
            if (o.width !== undefined && o.width !== 80) extra.width = o.width;
            return Object.keys(extra).length > 2 ? extra : null;
          })
          .filter((x): x is Record<string, unknown> => x !== null)
      : [];
    const params = full
      ? (f.params || []).map(p => ({
          name: p.name,
          dataType: p.data_type,
          ...(p.default_data != null && p.default_data !== ""
            ? { defaultData: p.default_data }
            : {})
        }))
      : [];
    const cond = f.properties?.conditions || "";
    const sql = f.properties?.sql || "";
    return {
      name: f.name,
      ...(f.disabled ? { disabled: true } : {}),
      mode: f.properties_class_name || "None",
      ...(outputs.length ? { outputs } : {}),
      ...(outputsTruncated
        ? { totalOutputs: rawOut.length, outputsTruncated: true }
        : {}),
      ...(outputDetails.length ? { outputDetails } : {}),
      ...(params.length ? { params } : {}),
      ...(cond ? { conditions: formatSqlExcerpt(cond, full, 200) } : {}),
      ...(sql ? { sql: formatSqlExcerpt(sql, full, 200) } : {})
    };
  });

  const links: PromptRuleLinkSummary[] = (mod.Links || []).map(l => {
    const cond = l.properties?.conditions || "";
    const sql = l.properties?.sql || "";
    return {
      name: l.name,
      ...(l.disabled ? { disabled: true } : {}),
      ...(l.properties?.module ? { targetModule: l.properties.module } : {}),
      ...(l.properties?.field_name ? { fieldName: l.properties.field_name } : {}),
      ...(cond ? { conditions: formatSqlExcerpt(cond, full, 200) } : {}),
      ...(sql ? { sql: formatSqlExcerpt(sql, full, 200) } : {})
    };
  });

  const queries: PromptRuleQuerySummary[] = (mod.Queries || []).map(q => {
    const rawOut = q.properties?.output || [];
    const outputsTruncated = !full && rawOut.length > 12;
    const shownOut = outputsTruncated ? rawOut.slice(0, 12) : rawOut;
    const outputs = shownOut.map(o => o.field_name || o.name).filter(Boolean);
    const outputDetails = full
      ? rawOut
          .map(o => {
            const extra: Record<string, unknown> = {
              name: o.name,
              fieldName: o.field_name
            };
            if (o.display_format) extra.displayFormat = o.display_format;
            if (o.footer_summary) extra.footerSummary = o.footer_summary;
            if (o.join_conditions) extra.joinConditions = o.join_conditions;
            if (o.sort_kind) extra.sortKind = o.sort_kind;
            if (o.summary) extra.summary = o.summary;
            if (o.visible === false) extra.visible = false;
            if (o.width !== undefined && o.width !== 80) extra.width = o.width;
            return Object.keys(extra).length > 2 ? extra : null;
          })
          .filter((x): x is Record<string, unknown> => x !== null)
      : [];
    const params = full
      ? (q.params || []).map(p => ({
          name: p.name,
          dataType: p.data_type,
          ...(p.default_data != null && p.default_data !== ""
            ? { defaultData: p.default_data }
            : {})
        }))
      : [];
    const cond = q.properties?.conditions || "";
    const sql = q.properties?.sql || "";
    return {
      name: q.name,
      ...(q.disabled ? { disabled: true } : {}),
      ...(q.properties?.data_link?.module
        ? { targetModule: q.properties.data_link.module }
        : {}),
      ...(q.properties?.data_link?.field_name
        ? { targetFieldName: q.properties.data_link.field_name }
        : {}),
      ...(outputs.length ? { outputs } : {}),
      ...(outputsTruncated
        ? { totalOutputs: rawOut.length, outputsTruncated: true }
        : {}),
      ...(outputDetails.length ? { outputDetails } : {}),
      ...(params.length ? { params } : {}),
      ...(cond ? { conditions: formatSqlExcerpt(cond, full, 200) } : {}),
      ...(sql ? { sql: formatSqlExcerpt(sql, full, 200) } : {})
    };
  });

  const mapRuleSummary = (
    r: NonNullable<NonNullable<ModuleInfoDto["advanced"]>["conditions_config"]>["config"] extends infer C
      ? C extends { ifElseList: Array<infer R> }
        ? R
        : any
      : any,
    groupName?: string
  ): PromptConditionRuleSummary => {
    const matched = r.matchedList || [];
    const unmatched = r.unmatchedList || [];
    return {
      name: r.name,
      ...(groupName ? { group: groupName } : {}),
      ...(r.mode ? { mode: r.mode } : {}),
      trigger: r.trigger || [],
      ...(r.triggerFields?.length ? { triggerFields: r.triggerFields } : {}),
      ...(r.ifList?.length ? { ifExpr: summarizeIfList(r.ifList) } : {}),
      ...(matched.length
        ? {
            actions: matched.map(
              (a: any) =>
                `${a.action || "op"}:${a.controlData || ""}=${String(a.changeData ?? "")}`
            )
          }
        : {}),
      ...(unmatched.length
        ? {
            unmatchedActions: unmatched.map(
              (a: any) =>
                `${a.action || "op"}:${a.controlData || ""}=${String(a.changeData ?? "")}`
            )
          }
        : {})
    };
  };

  const conditionRules: PromptConditionRuleSummary[] = [
    ...(mod.advanced?.conditions_config?.config?.ifElseList || []).map(r =>
      mapRuleSummary(r)
    ),
    ...(mod.groups || []).flatMap(g =>
      (g.advanced?.conditions_config?.config?.ifElseList || []).map(r =>
        mapRuleSummary(r, g.name)
      )
    )
  ];

  const viewSql = mod.view_sql || "";

  return {
    name: mod.name,
    table: mod.table_name,
    disabled: Boolean(mod.disabled),
    ...(mod.caption && mod.caption !== mod.name ? { caption: mod.caption } : {}),
    ...(mod.title_field ? { titleField: mod.title_field } : {}),
    ...(mod.advance_search ? { advanceSearch: true } : {}),
    ...(mod.user_define ? { userDefine: true } : {}),
    ...(viewSql ? { viewSql: formatSqlExcerpt(viewSql, full, 400) } : {}),
    ...(mod.encryption && mod.encryption !== "etGeneral" && mod.encryption !== "etNone"
      ? { encryption: mod.encryption }
      : {}),
    ...(Object.keys(behaviorDiff).length ? { behavior: behaviorDiff } : {}),
    ...(modTrans ? { translations: modTrans } : {}),
    groups: (mod.groups || []).map(g => {
      const gTrans = compactTranslations(g.languages);
      const allGroupFields = g.fields || [];
      const fieldsTruncated = !full && allGroupFields.length > 400;
      const groupFields = fieldsTruncated
        ? allGroupFields.slice(0, 400)
        : allGroupFields;
      return {
        name: g.name,
        isTable: Boolean(g.is_table),
        disabled: Boolean(g.disabled),
        ...(g.caption && g.caption !== g.name ? { caption: g.caption } : {}),
        ...(g.edit?.visible === false ? { visible: false } : {}),
        ...(g.edit?.enabled === false ? { enabled: false } : {}),
        ...(g.edit?.read_only ? { readOnly: true } : {}),
        ...(g.edit?.expanded === false ? { expanded: false } : {}),
        ...(g.edit?.columns !== undefined && g.edit.columns !== 3
          ? { columns: g.edit.columns }
          : {}),
        ...(g.search?.searchable === false ? { searchable: false } : {}),
        ...(g.search?.show_in_parent ? { showInParent: true } : {}),
        ...(g.edit?.label_position && g.edit.label_position !== "lpLeft"
          ? { labelPosition: g.edit.label_position }
          : {}),
        ...(g.edit?.mode && g.edit.mode !== "emDefault" ? { mode: g.edit.mode } : {}),
        ...(g.view?.auto_width ? { autoWidth: true } : {}),
        ...(g.view?.height ? { height: g.view.height } : {}),
        ...(g.is_table && g.db?.table_name ? { tableName: g.db.table_name } : {}),
        ...(gTrans ? { translations: gTrans } : {}),
        ...(fieldsTruncated
          ? { totalFieldCount: allGroupFields.length, fieldsTruncated: true }
          : {}),
        fields: groupFields.map(f => serializeFieldSparse(f, full))
      };
    }),
    ...(fills.length ? { fills } : {}),
    ...(links.length ? { links } : {}),
    ...(queries.length ? { queries } : {}),
    ...(conditionRules.length ? { conditionRules } : {})
  };
}

/**
 * 构建提交给后端/直连大模型的精简引用关系切片，避免发送整个 AccountDto 造成上下文冗余
 */
export function buildCompactLineageSlice(
  account: AccountDto,
  currentModule?: ModuleInfoDto | null,
  promptText?: string
) {
  const index = buildAccountLineage(account);
  const focusNames = new Set<string>();
  if (currentModule?.name) focusNames.add(currentModule.name);
  for (const mod of findMatchedModules(account, currentModule, promptText)) {
    focusNames.add(mod.name);
  }
  const related = focusNames.size
    ? index.edges.filter(
        e => focusNames.has(e.ownerModule) || focusNames.has(e.targetModule)
      )
    : [];

  return {
    moduleCount: index.moduleByName.size,
    edgeCount: index.edges.length,
    relatedEdges: related.slice(0, 40).map(e => ({
      kind: e.kind,
      ownerModule: e.ownerModule,
      targetModule: e.targetModule,
      targetPath: e.targetPath,
      detail: e.detail
    }))
  };
}

function sameStringList(a?: string[], b?: string[]): boolean {
  const left = [...(a || [])].sort();
  const right = [...(b || [])].sort();
  return left.length === right.length && left.every((v, idx) => v === right[idx]);
}

/**
 * 采集账套当前静态基线索引（用于固定放在会话前缀 system 消息中以稳定命中 Prompt Cache）。
 */
export function captureSessionStaticBaseline(account: AccountDto): StaticPromptIndex {
  const raw = toRaw(account);
  const langRaw = raw.UIProperties?.Languages?.Item as
    | Array<{ "@Name"?: string }>
    | { "@Name"?: string }
    | undefined;
  const langList = !langRaw ? [] : Array.isArray(langRaw) ? langRaw : [langRaw];
  const enabledLanguages = [
    ...new Set([
      "$00000804",
      ...langList
        .map(item => item?.["@Name"])
        .filter((c): c is string => Boolean(c))
    ])
  ];

  const catalogs = (raw.catalogs || [])
    .filter(c => c.disabled || !(c.modules || []).length)
    .map(c => ({
      name: c.name,
      ...(c.disabled ? { disabled: true } : {}),
      moduleCount: (c.modules || []).length
    }));

  const dictionaries = (raw.dictionaries || []).map(dict => {
    const disabledFields = (dict.fields || [])
      .filter(f => f.disabled)
      .map(f => f.name);
    return {
      name: dict.name,
      table: dict.table_name,
      ...(dict.disabled ? { disabled: true } : {}),
      fieldCount: (dict.fields || []).length,
      ...(disabledFields.length ? { disabledFields } : {})
    };
  });

  const modulesSummary = (raw.catalogs || []).flatMap(cat =>
    (cat.modules || []).map(mod => ({
      catalog: cat.name,
      name: mod.name,
      table: mod.table_name,
      disabled: Boolean(mod.disabled),
      groups: (mod.groups || []).map(g => ({
        name: g.name,
        isTable: Boolean(g.is_table),
        disabled: Boolean(g.disabled),
        fieldCount: (g.fields || []).length
      }))
    }))
  );

  return {
    accountName: raw.name,
    enabledLanguages,
    ...(catalogs.length ? { catalogs } : {}),
    dictionaries,
    modulesSummary
  };
}

/**
 * 计算当前实时账套结构相对于会话基线索引的增量变化，供追加在尾部 user 消息中。
 */
export function diffStaticPromptIndex(
  baseline: StaticPromptIndex,
  current: StaticPromptIndex
): StaticIndexDelta | null {
  const delta: StaticIndexDelta = {};

  const baseLangSet = new Set(baseline.enabledLanguages);
  const curLangSet = new Set(current.enabledLanguages);
  const addedLanguages = current.enabledLanguages.filter(l => !baseLangSet.has(l));
  const removedLanguages = baseline.enabledLanguages.filter(l => !curLangSet.has(l));
  if (addedLanguages.length) delta.addedLanguages = addedLanguages;
  if (removedLanguages.length) delta.removedLanguages = removedLanguages;

  const baseCats = new Map((baseline.catalogs || []).map(c => [c.name, c]));
  const curCats = new Map((current.catalogs || []).map(c => [c.name, c]));
  const addedCatalogs: StaticPromptCatalogSummary[] = [];
  const removedCatalogs: string[] = [];
  const updatedCatalogs: StaticPromptCatalogSummary[] = [];
  for (const [name, c] of curCats) {
    const prev = baseCats.get(name);
    if (!prev) addedCatalogs.push(c);
    else if (Boolean(prev.disabled) !== Boolean(c.disabled) || prev.moduleCount !== c.moduleCount) {
      updatedCatalogs.push(c);
    }
  }
  for (const name of baseCats.keys()) {
    if (!curCats.has(name)) removedCatalogs.push(name);
  }
  if (addedCatalogs.length) delta.addedCatalogs = addedCatalogs;
  if (removedCatalogs.length) delta.removedCatalogs = removedCatalogs;
  if (updatedCatalogs.length) delta.updatedCatalogs = updatedCatalogs;

  const baseDicts = new Map(baseline.dictionaries.map(d => [d.name, d]));
  const curDicts = new Map(current.dictionaries.map(d => [d.name, d]));
  const addedDictionaries: StaticPromptDictionarySummary[] = [];
  const removedDictionaries: string[] = [];
  const updatedDictionaries: NonNullable<StaticIndexDelta["updatedDictionaries"]> = [];
  for (const [name, d] of curDicts) {
    const prev = baseDicts.get(name);
    if (!prev) {
      addedDictionaries.push(d);
      continue;
    }
    const patch: NonNullable<StaticIndexDelta["updatedDictionaries"]>[number] = { name };
    let changed = false;
    if (prev.table !== d.table) {
      patch.table = d.table;
      changed = true;
    }
    if (Boolean(prev.disabled) !== Boolean(d.disabled)) {
      patch.disabled = Boolean(d.disabled);
      changed = true;
    }
    if (prev.fieldCount !== d.fieldCount) {
      patch.fieldCount = d.fieldCount;
      changed = true;
    }
    if (!sameStringList(prev.disabledFields, d.disabledFields)) {
      patch.disabledFields = d.disabledFields || [];
      changed = true;
    }
    if (changed) updatedDictionaries.push(patch);
  }
  for (const name of baseDicts.keys()) {
    if (!curDicts.has(name)) removedDictionaries.push(name);
  }
  if (addedDictionaries.length) delta.addedDictionaries = addedDictionaries;
  if (removedDictionaries.length) delta.removedDictionaries = removedDictionaries;
  if (updatedDictionaries.length) delta.updatedDictionaries = updatedDictionaries;

  const baseMods = new Map(baseline.modulesSummary.map(m => [m.name, m]));
  const curMods = new Map(current.modulesSummary.map(m => [m.name, m]));
  const addedModules: StaticPromptModuleSummary[] = [];
  const removedModules: Array<{ catalog: string; name: string; table: string }> = [];
  const updatedModules: NonNullable<StaticIndexDelta["updatedModules"]> = [];
  for (const [name, mod] of curMods) {
    const prev = baseMods.get(name);
    if (!prev) {
      addedModules.push(mod);
      continue;
    }
    const modPatch: NonNullable<StaticIndexDelta["updatedModules"]>[number] = { name };
    let modChanged = false;
    if (prev.catalog !== mod.catalog) {
      modPatch.catalog = mod.catalog;
      modChanged = true;
    }
    if (prev.table !== mod.table) {
      modPatch.table = mod.table;
      modChanged = true;
    }
    if (prev.disabled !== mod.disabled) {
      modPatch.disabled = mod.disabled;
      modChanged = true;
    }
    const prevGroups = new Map(prev.groups.map(g => [g.name, g]));
    const curGroups = new Map(mod.groups.map(g => [g.name, g]));
    const addedGroups: StaticPromptModuleGroupSummary[] = [];
    const removedGroups: string[] = [];
    const updatedGroups: NonNullable<
      NonNullable<StaticIndexDelta["updatedModules"]>[number]["updatedGroups"]
    > = [];
    for (const [gName, g] of curGroups) {
      const prevG = prevGroups.get(gName);
      if (!prevG) {
        addedGroups.push(g);
        continue;
      }
      const gPatch: (typeof updatedGroups)[number] = { name: gName };
      let gChanged = false;
      if (prevG.isTable !== g.isTable) {
        gPatch.isTable = g.isTable;
        gChanged = true;
      }
      if (prevG.disabled !== g.disabled) {
        gPatch.disabled = g.disabled;
        gChanged = true;
      }
      if (prevG.fieldCount !== g.fieldCount) {
        gPatch.fieldCount = g.fieldCount;
        gChanged = true;
      }
      if (gChanged) updatedGroups.push(gPatch);
    }
    for (const gName of prevGroups.keys()) {
      if (!curGroups.has(gName)) removedGroups.push(gName);
    }
    if (addedGroups.length) {
      modPatch.addedGroups = addedGroups;
      modChanged = true;
    }
    if (removedGroups.length) {
      modPatch.removedGroups = removedGroups;
      modChanged = true;
    }
    if (updatedGroups.length) {
      modPatch.updatedGroups = updatedGroups;
      modChanged = true;
    }
    if (modChanged) updatedModules.push(modPatch);
  }
  for (const [name, prev] of baseMods) {
    if (!curMods.has(name)) {
      removedModules.push({ catalog: prev.catalog, name: prev.name, table: prev.table });
    }
  }
  if (addedModules.length) delta.addedModules = addedModules;
  if (removedModules.length) delta.removedModules = removedModules;
  if (updatedModules.length) delta.updatedModules = updatedModules;

  return Object.keys(delta).length ? delta : null;
}

/**
 * 构建当前账套、当前打开模块及自然语言命中模块的紧凑稀疏上下文：
 * 全局仅传轻量目录/模块/字典索引，仅对当前或命中对象展开完整非默认属性，避免无效 token 消耗。
 * 当传入会话基线 `sessionBaseline` 时，保持基线不变以锁定前缀缓存，仅将结构变动通过 `staticDelta` 下发。
 */
export function buildAccountPromptContext(
  account: AccountDto,
  currentModule?: ModuleInfoDto | null,
  selection?: { name: string; type: string } | null,
  options?: {
    prompt?: string;
    skipContextKeywordMatch?: boolean;
    sessionBaseline?: StaticPromptIndex | null;
  }
): AccountPromptContext {
  const liveIndex = captureSessionStaticBaseline(account);
  const frozenBaseline =
    options?.sessionBaseline && options.sessionBaseline.accountName === liveIndex.accountName
      ? options.sessionBaseline
      : undefined;
  const staticDelta = frozenBaseline ? diffStaticPromptIndex(frozenBaseline, liveIndex) : null;

  const cur = currentModule ? serializeModuleDetail(currentModule) : null;
  const matchedModules = options?.skipContextKeywordMatch
    ? []
    : findMatchedModules(account, currentModule, options?.prompt).map(m => serializeModuleDetail(m));
  const matchedDictionaries = options?.skipContextKeywordMatch
    ? []
    : findMatchedDictionaries(account, options?.prompt).map(d => serializeDictionaryDetail(d));

  return {
    accountName: liveIndex.accountName,
    enabledLanguages: liveIndex.enabledLanguages,
    ...(liveIndex.catalogs?.length ? { catalogs: liveIndex.catalogs } : {}),
    dictionaries: liveIndex.dictionaries,
    modulesSummary: liveIndex.modulesSummary,
    currentModule: cur,
    matchedModules,
    ...(matchedDictionaries.length ? { matchedDictionaries } : {}),
    selection: selection ? { ...selection } : null,
    ...(frozenBaseline ? { staticBaseline: frozenBaseline } : {}),
    ...(staticDelta ? { staticDelta } : {})
  };
}
