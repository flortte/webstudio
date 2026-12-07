/* 构建账套引用关系，提供结构概览、影响分析、校验报告和修复预览。 */
import { toRaw } from "vue";
import {
  type AccountCheckInfoDto,
  AccountCheckMappedTypeDatas,
  type AccountDto,
  type DictionariesInfoDto,
  type FieldInfoDto,
  type GroupInfoDto,
  MajorCategoryTypeMappedDatas,
  type ModuleInfoDto
} from "@/model/account-model";
import { systemI18nDataValues } from "@/model/const/language";
import type {
  AccountCheckObjType,
  BasicDataType,
  MajorCategoryType
} from "@/model/properties-model";
import { AccountHelper } from "@/utils/account-helper";
import {
  findMatchedDictionaries,
  findMatchedModules,
  getAccountObjectNames,
  normalizeAccountObjectName
} from "@/utils/agent-account-matching";
import type { AgentAction } from "@/utils/agent-executor";

export interface SelectionContext {
  name: string;
  type: string;
}

export interface LineageRef {
  kind:
    | "Fill"
    | "CalcField"
    | "StatisticField"
    | "Temporary"
    | "FootCalc"
    | "Link"
    | "Query"
    | "ButtonEdit"
    | "ComboBox"
    | "TitleField"
    | "Snapshot"
    | "Thumbnails"
    | "ConditionsConfig";
  ownerModule: string;
  ownerLabel: string;
  targetPath: string;
  targetModule: string;
  detail: string;
  dest_field?: string;
}

export interface AccountLineageIndex {
  moduleByName: Map<string, { catalogName: string; module: ModuleInfoDto }>;
  ambiguousModuleNames: Set<string>;
  dictByName: Map<string, DictionariesInfoDto>;
  edges: LineageRef[];
}

export interface LineageImpactItem {
  moduleName: string;
  moduleRid?: string;
  section?: "fill" | "link" | "query";
  groupRid?: string;
  usages: string[];
}

export interface OverviewCatalogItem {
  rid: string;
  name: string;
  modules: Array<{
    rid: string;
    name: string;
    fieldCount: number;
  }>;
}

export interface LineageCardData {
  kind: "module" | "field" | "overview";
  title: string;
  subtitle: string;
  meta: string[];
  upstreamTitle: string;
  upstreamSummary: string;
  upstreamModules: string[];
  downstreamTitle: string;
  downstreamSummary: string;
  downstreamItems: LineageImpactItem[];
  catalogs?: OverviewCatalogItem[];
}

export interface VerifyCategoryCount {
  key: MajorCategoryType;
  label: string;
  errors: number;
  warnings: number;
}

export interface VerifyCardData {
  accountName: string;
  totalErrors: number;
  totalWarnings: number;
  categories: VerifyCategoryCount[];
}

export interface AnalysisResult {
  text: string;
  card: LineageCardData;
}

export interface VerificationSummary {
  totalErrors: number;
  totalWarnings: number;
  reportText: string;
  card: VerifyCardData;
}

export type VerifyFixStrategy = "direct" | "ai" | "manual";

export interface VerifyFixPreviewItem {
  id: string;
  majorKey: MajorCategoryType;
  objType: AccountCheckObjType;
  level: "error" | "warning";
  majorLabel: string;
  typeLabel: string;
  path: string;
  value: string;
  rawValue: string;
  beforeValue?: string;
  afterValue?: string;
  msg: string;
  strategy: VerifyFixStrategy;
  suggestion: string;
  checked: boolean;
  actions?: AgentAction[];
}

export interface VerifyFixPreviewPlan {
  accountName: string;
  totalErrors: number;
  totalWarnings: number;
  directCount: number;
  aiCount: number;
  manualCount: number;
  fingerprint: string;
  applied?: boolean;
  items: VerifyFixPreviewItem[];
}

const BRACKET_REF_RE = /[@#]?\[([^\[\]\r\n]+)\]/g;
const DOT_PATH_RE =
  /(?=.*[\u4e00-\u9fa5]|.*[A-Za-z])([\u4e00-\u9fa5A-Za-z0-9_￥$]+)\s*\.\s*([\u4e00-\u9fa5A-Za-z0-9_￥$]+)(?:\s*\.\s*([\u4e00-\u9fa5A-Za-z0-9_￥$]+))?/gu;

const FIELD_TYPE_LABELS: Record<BasicDataType, string> = {
  dtString: "文本",
  dtInteger: "整数",
  dtFloat: "小数",
  dtBoolean: "勾选",
  dtDateTime: "日期时间",
  dtMemo: "多行备注",
  dtImage: "图片",
  dtBinary: "二进制",
  dtTimeStamp: "时间戳",
  dtUrl: "网址链接"
};

const EDGE_USAGE_LABELS: Record<LineageRef["kind"], string> = {
  Fill: "数据带入",
  CalcField: "公式计算",
  StatisticField: "跨表统计",
  Temporary: "动态显示计算",
  FootCalc: "列表合计公式",
  Link: "单据跳转",
  Query: "关联明细查询",
  ButtonEdit: "弹窗选择关联",
  ComboBox: "下拉选项引用",
  TitleField: "模块标题",
  Snapshot: "图片预览",
  Thumbnails: "图文卡片",
  ConditionsConfig: "条件联动规则"
};

function normalizeLanguageNames(account: AccountDto): string[] {
  const item = account.UIProperties?.Languages?.Item as
    | Array<{ "@Name"?: string }>
    | { "@Name"?: string }
    | undefined;
  const rawList = !item ? [] : Array.isArray(item) ? item : [item];
  const codes = rawList
    .map(entry => entry?.["@Name"])
    .filter((code): code is string => typeof code === "string" && !!code);
  const effective = codes.length ? codes : ["$00000804"];
  return effective.map(code => systemI18nDataValues[code] || code);
}

function getModulePrefix(path: string): string {
  const idx = path.indexOf(".");
  return idx > 0 ? path.slice(0, idx).trim() : path.trim();
}

function extractExprRefs(
  expr: string | null | undefined,
  knownOwners: Set<string>
): string[] {
  if (!expr || typeof expr !== "string" || !expr.trim()) return [];
  const refs = new Set<string>();

  for (const match of expr.matchAll(BRACKET_REF_RE)) {
    const inner = match[1]?.trim();
    if (inner && inner.includes(".")) {
      refs.add(inner);
    }
  }

  for (const match of expr.matchAll(DOT_PATH_RE)) {
    const seg1 = match[1]?.trim();
    const seg2 = match[2]?.trim();
    const seg3 = match[3]?.trim();
    if (!seg1 || !seg2) continue;
    const path = seg3 ? `${seg1}.${seg2}.${seg3}` : `${seg1}.${seg2}`;
    if (knownOwners.has(seg1) || seg1.startsWith("Sys_")) {
      refs.add(path);
    }
  }

  return [...refs];
}

function pushEdge(edges: LineageRef[], seen: Set<string>, edge: LineageRef) {
  const key = `${edge.kind}|${edge.ownerModule}|${edge.ownerLabel}|${edge.targetPath}|${edge.detail}`;
  if (seen.has(key)) return;
  seen.add(key);
  edges.push(edge);
}

function collectConditionConfigEdges(
  ownerModule: string,
  ownerScope: string,
  configRoot: ModuleInfoDto["advanced"]["conditions_config"] | undefined,
  knownOwners: Set<string>,
  edges: LineageRef[],
  seen: Set<string>
) {
  const list = configRoot?.config?.ifElseList;
  if (!Array.isArray(list) || !list.length) return;

  for (const rule of list) {
    const ruleLabel = `${ownerScope}条件(${rule.name || "未命名"})`;
    const candidates: Array<{ label: string; value: unknown }> = [];

    for (const tf of rule.triggerFields || []) {
      candidates.push({ label: "触发字段", value: tf });
    }
    const visitIf = (
      items?: Array<{
        dataField?: string | null;
        dataValue?: string | null;
        children?: any[];
      }>
    ) => {
      if (!Array.isArray(items)) return;
      for (const item of items) {
        candidates.push({ label: "条件字段", value: item.dataField });
        candidates.push({ label: "条件取值", value: item.dataValue });
        visitIf(item.children);
      }
    };
    visitIf(rule.ifList);

    for (const exe of [
      ...(rule.matchedList || []),
      ...(rule.unmatchedList || [])
    ]) {
      const action = exe.action || "联动";
      candidates.push({ label: action, value: exe.controlData });
      candidates.push({ label: action, value: exe.changeData });
      if (
        action === "fill" &&
        typeof exe.changeData === "string" &&
        exe.changeData
      ) {
        pushEdge(edges, seen, {
          kind: "ConditionsConfig",
          ownerModule,
          ownerLabel: ruleLabel,
          targetPath: `${ownerModule}.${exe.changeData}`,
          targetModule: ownerModule,
          detail: `挂载字段触发填充（${exe.changeData}）`
        });
      }
      if (Array.isArray(exe.params)) {
        for (const p of exe.params) {
          candidates.push({ label: action, value: p });
        }
      }
    }

    for (const candidate of candidates) {
      if (typeof candidate.value !== "string" || !candidate.value.trim())
        continue;
      for (const ref of extractExprRefs(candidate.value, knownOwners)) {
        pushEdge(edges, seen, {
          kind: "ConditionsConfig",
          ownerModule,
          ownerLabel: ruleLabel,
          targetPath: ref,
          targetModule: getModulePrefix(ref),
          detail: `条件联动引用 ${ref}`
        });
      }
    }
  }
}

/**
 * 构建当前账套的纯只读结构索引与跨模块引用边
 */
export function buildAccountLineage(account: AccountDto): AccountLineageIndex {
  const raw = toRaw(account);
  const moduleByName = new Map<
    string,
    { catalogName: string; module: ModuleInfoDto }
  >();
  const dictByName = new Map<string, DictionariesInfoDto>();
  const ambiguousModuleNames = new Set<string>();
  const knownOwners = new Set<string>();
  const edges: LineageRef[] = [];
  const seen = new Set<string>();

  for (const dict of raw.dictionaries || []) {
    if (dict.name) {
      dictByName.set(dict.name, dict);
      knownOwners.add(dict.name);
    }
  }
  for (const catalog of raw.catalogs || []) {
    for (const mod of catalog.modules || []) {
      if (mod.name) {
        if (moduleByName.has(mod.name)) ambiguousModuleNames.add(mod.name);
        moduleByName.set(mod.name, { catalogName: catalog.name, module: mod });
        knownOwners.add(mod.name);
      }
    }
  }

  for (const catalog of raw.catalogs || []) {
    for (const mod of catalog.modules || []) {
      const modName = mod.name;

      if (mod.title_field) {
        const path = mod.title_field.includes(".")
          ? mod.title_field
          : `${modName}.${mod.title_field}`;
        pushEdge(edges, seen, {
          kind: "TitleField",
          ownerModule: modName,
          ownerLabel: modName,
          targetPath: path,
          targetModule: getModulePrefix(path),
          detail: `设为模块标题字段`
        });
      }

      for (const fill of mod.Fills || []) {
        const fillLabel = fill.name || "数据填充";
        for (const out of fill.properties?.output || []) {
          if (out.source_field) {
            pushEdge(edges, seen, {
              kind: "Fill",
              ownerModule: modName,
              ownerLabel: fillLabel,
              targetPath: out.source_field,
              targetModule: getModulePrefix(out.source_field),
              detail: `${out.source_field} 带入到 ${out.dest_field || "当前模块"}`,
              dest_field: out.dest_field || "当前模块"
            });
          }
          if (out.dest_field) {
            pushEdge(edges, seen, {
              kind: "Fill",
              ownerModule: modName,
              ownerLabel: fillLabel,
              targetPath: out.dest_field,
              targetModule: getModulePrefix(out.dest_field),
              detail: `${out.source_field || "来源数据"} 带入到 ${out.dest_field}`,
              dest_field: out.dest_field || "当前模块"
            });
          }
          for (const ref of extractExprRefs(out.join_conditions, knownOwners)) {
            pushEdge(edges, seen, {
              kind: "Fill",
              ownerModule: modName,
              ownerLabel: fillLabel,
              targetPath: ref,
              targetModule: getModulePrefix(ref),
              detail: `关联筛选条件引用 ${ref}`
            });
          }
        }
        const expr =
          fill.properties_class_name === "SQLScript"
            ? fill.properties?.sql
            : fill.properties?.conditions;
        for (const ref of extractExprRefs(expr, knownOwners)) {
          pushEdge(edges, seen, {
            kind: "Fill",
            ownerModule: modName,
            ownerLabel: fillLabel,
            targetPath: ref,
            targetModule: getModulePrefix(ref),
            detail: `填充过滤条件引用 ${ref}`
          });
        }
      }

      for (const link of mod.Links || []) {
        const linkLabel = link.name || "单据链接";
        const targetMod = link.properties?.module;
        if (targetMod) {
          pushEdge(edges, seen, {
            kind: "Link",
            ownerModule: modName,
            ownerLabel: linkLabel,
            targetPath: targetMod,
            targetModule: targetMod,
            detail: `跳转查看 ${targetMod}`
          });
        }
        const expr =
          link.properties_class_name === "SQLScript"
            ? link.properties?.sql
            : link.properties?.conditions;
        for (const ref of extractExprRefs(expr, knownOwners)) {
          pushEdge(edges, seen, {
            kind: "Link",
            ownerModule: modName,
            ownerLabel: linkLabel,
            targetPath: ref,
            targetModule: getModulePrefix(ref),
            detail: `链接匹配条件引用 ${ref}`
          });
        }
      }

      for (const query of mod.Queries || []) {
        const queryLabel = query.name || "关联查询";
        if (query.properties?.data_link?.module) {
          pushEdge(edges, seen, {
            kind: "Query",
            ownerModule: modName,
            ownerLabel: queryLabel,
            targetPath: query.properties.data_link.module,
            targetModule: query.properties.data_link.module,
            detail: `查询关联 ${query.properties.data_link.module}`
          });
        }
        for (const out of query.properties?.output || []) {
          if (out.field_name && out.field_name.includes(".")) {
            pushEdge(edges, seen, {
              kind: "Query",
              ownerModule: modName,
              ownerLabel: queryLabel,
              targetPath: out.field_name,
              targetModule: getModulePrefix(out.field_name),
              detail: `查询展示字段 ${out.field_name}`
            });
          }
          for (const ref of extractExprRefs(out.join_conditions, knownOwners)) {
            pushEdge(edges, seen, {
              kind: "Query",
              ownerModule: modName,
              ownerLabel: queryLabel,
              targetPath: ref,
              targetModule: getModulePrefix(ref),
              detail: `查询关联引用 ${ref}`
            });
          }
        }
        const expr =
          query.properties_class_name === "SQLScript"
            ? query.properties?.sql
            : query.properties?.conditions;
        for (const ref of extractExprRefs(expr, knownOwners)) {
          pushEdge(edges, seen, {
            kind: "Query",
            ownerModule: modName,
            ownerLabel: queryLabel,
            targetPath: ref,
            targetModule: getModulePrefix(ref),
            detail: `查询条件引用 ${ref}`
          });
        }
      }

      if (
        mod.advanced?.snapshot_class_name &&
        mod.advanced.snapshot_class_name !== "None"
      ) {
        const snap = mod.advanced.snapshot;
        for (const str of [snap?.field_name, snap?.conditions, snap?.sql]) {
          for (const ref of extractExprRefs(str, knownOwners)) {
            pushEdge(edges, seen, {
              kind: "Snapshot",
              ownerModule: modName,
              ownerLabel: modName,
              targetPath: ref,
              targetModule: getModulePrefix(ref),
              detail: `图片预览使用 ${ref}`
            });
          }
        }
      }
      if (
        mod.advanced?.thumbnails_class_name &&
        mod.advanced.thumbnails_class_name !== "None"
      ) {
        const thumb = mod.advanced.thumbnails;
        for (const str of [
          thumb?.photo_field,
          thumb?.title,
          thumb?.footer,
          thumb?.conditions,
          thumb?.sql
        ]) {
          for (const ref of extractExprRefs(str, knownOwners)) {
            pushEdge(edges, seen, {
              kind: "Thumbnails",
              ownerModule: modName,
              ownerLabel: modName,
              targetPath: ref,
              targetModule: getModulePrefix(ref),
              detail: `图文模式展示 ${ref}`
            });
          }
        }
      }
      collectConditionConfigEdges(
        modName,
        modName,
        mod.advanced?.conditions_config,
        knownOwners,
        edges,
        seen
      );

      for (const group of mod.groups || []) {
        collectConditionConfigEdges(
          modName,
          `${modName}.${group.name}`,
          group.advanced?.conditions_config,
          knownOwners,
          edges,
          seen
        );

        for (const field of group.fields || []) {
          const fieldPath = group.is_table
            ? `${modName}.${group.name}.${field.name}`
            : `${modName}.${field.name}`;

          if (field.data?.formula_class_name === "CalcField") {
            const formula = field.data.formula?.formula;
            for (const ref of extractExprRefs(formula, knownOwners)) {
              pushEdge(edges, seen, {
                kind: "CalcField",
                ownerModule: modName,
                ownerLabel: fieldPath,
                targetPath: ref,
                targetModule: getModulePrefix(ref),
                detail: `参与字段计算（${formula}）`
              });
            }
            const formulaObj = field.data.formula as
              | { divisor_guard?: string[] }
              | null
              | undefined;
            for (const guard of formulaObj?.divisor_guard || []) {
              if (guard && guard.includes(".")) {
                pushEdge(edges, seen, {
                  kind: "CalcField",
                  ownerModule: modName,
                  ownerLabel: fieldPath,
                  targetPath: guard,
                  targetModule: getModulePrefix(guard),
                  detail: `除零保护引用 ${guard}`
                });
              }
            }
          } else if (field.data?.formula_class_name === "StatisticField") {
            for (const str of [
              field.data.formula?.formula,
              field.data.formula?.conditions
            ]) {
              for (const ref of extractExprRefs(str, knownOwners)) {
                pushEdge(edges, seen, {
                  kind: "StatisticField",
                  ownerModule: modName,
                  ownerLabel: fieldPath,
                  targetPath: ref,
                  targetModule: getModulePrefix(ref),
                  detail: `统计汇总 ${field.data.formula?.formula || ref}`
                });
              }
            }
          }

          if (field.data?.type === "Temporary" && field.data.definition) {
            for (const ref of extractExprRefs(
              field.data.definition,
              knownOwners
            )) {
              pushEdge(edges, seen, {
                kind: "Temporary",
                ownerModule: modName,
                ownerLabel: fieldPath,
                targetPath: ref,
                targetModule: getModulePrefix(ref),
                detail: `动态显示引用（${field.data.definition}）`
              });
            }
          }

          if (
            field.view?.summary === "skFootCalculation" &&
            field.view.foot_calculation_formula_class_name === "CalcField"
          ) {
            const footFormula = field.view.foot_calculation_formula?.formula;
            for (const ref of extractExprRefs(footFormula, knownOwners)) {
              pushEdge(edges, seen, {
                kind: "FootCalc",
                ownerModule: modName,
                ownerLabel: fieldPath,
                targetPath: ref,
                targetModule: getModulePrefix(ref),
                detail: `列表页脚计算（${footFormula}）`
              });
            }
          }

          if (
            field.edit?.editor === "ButtonEdit" &&
            field.edit.link_class_name
          ) {
            const linkCls = field.edit.link_class_name;
            const targetObj =
              field.edit.link?.object_name || field.edit.object_name;
            if (linkCls === "Module" || linkCls === "Dictionary") {
              if (targetObj) {
                pushEdge(edges, seen, {
                  kind: "ButtonEdit",
                  ownerModule: modName,
                  ownerLabel: fieldPath,
                  targetPath: targetObj,
                  targetModule: getModulePrefix(targetObj),
                  detail: `弹窗选择 ${targetObj}`
                });
              }
            } else if (
              linkCls === "DataFill" ||
              linkCls === "DataLink" ||
              linkCls === "DataQuery"
            ) {
              if (targetObj) {
                pushEdge(edges, seen, {
                  kind: "ButtonEdit",
                  ownerModule: modName,
                  ownerLabel: fieldPath,
                  targetPath: `${modName}.${targetObj}`,
                  targetModule: modName,
                  detail: `按钮触发「${targetObj}」`
                });
              }
            }
          }

          if (
            (field.edit?.editor === "ComboBox" ||
              field.edit?.editor === "CheckComboBox") &&
            (field.edit.items_class_name === "Expression" ||
              field.edit.items_class_name === "SQLScript")
          ) {
            const items = field.edit.items;
            if (items?.field_name && items.field_name.includes(".")) {
              pushEdge(edges, seen, {
                kind: "ComboBox",
                ownerModule: modName,
                ownerLabel: fieldPath,
                targetPath: items.field_name,
                targetModule: getModulePrefix(items.field_name),
                detail: `下拉选择引用 ${items.field_name}`
              });
            }
            const expr =
              field.edit.items_class_name === "SQLScript"
                ? items?.sql
                : items?.conditions;
            for (const ref of extractExprRefs(expr, knownOwners)) {
              pushEdge(edges, seen, {
                kind: "ComboBox",
                ownerModule: modName,
                ownerLabel: fieldPath,
                targetPath: ref,
                targetModule: getModulePrefix(ref),
                detail: `下拉过滤引用 ${ref}`
              });
            }
          }
        }
      }
    }
  }

  return { moduleByName, ambiguousModuleNames, dictByName, edges };
}

function groupEdgesByOwnerModule(
  edges: LineageRef[],
  index: AccountLineageIndex
): LineageImpactItem[] {
  const byModule = new Map<string, LineageRef[]>();
  for (const edge of edges) {
    if (!edge.ownerModule) continue;
    const references = byModule.get(edge.ownerModule);
    if (references) references.push(edge);
    else byModule.set(edge.ownerModule, [edge]);
  }
  return [...byModule.entries()].map(([moduleName, references]) => {
    const mod = index.ambiguousModuleNames.has(moduleName)
      ? undefined
      : index.moduleByName.get(moduleName)?.module;
    const item: LineageImpactItem = {
      moduleName,
      moduleRid: mod?.rid,
      usages: [
        ...new Set(
          references.map(ref => EDGE_USAGE_LABELS[ref.kind] || ref.kind)
        )
      ]
    };
    const first = references[0];
    if (
      mod &&
      (first.kind === "Fill" ||
        first.kind === "Link" ||
        first.kind === "Query") &&
      references.every(ref => ref.kind === first.kind)
    ) {
      const sections = { Fill: "fill", Link: "link", Query: "query" } as const;
      item.section = sections[first.kind];
    } else if (mod) {
      const group = findFieldInModule(mod, first.ownerLabel)?.group;
      if (
        group?.rid &&
        references.every(
          ref => findFieldInModule(mod, ref.ownerLabel)?.group === group
        )
      ) {
        item.groupRid = group.rid;
      }
    }
    return item;
  });
}

/**
 * 格式化当前账套全局结构概览（纯只读，无 Markdown 符号）
 */
export function formatAccountOverviewResult(
  account: AccountDto
): AnalysisResult {
  const raw = toRaw(account);
  const catalogs = raw.catalogs || [];
  const dicts = raw.dictionaries || [];
  let moduleCount = 0;
  let subTableCount = 0;
  let fieldCount = 0;
  let ruleCount = 0;

  for (const catalog of catalogs) {
    for (const mod of catalog.modules || []) {
      moduleCount++;
      ruleCount +=
        (mod.Fills?.length || 0) +
        (mod.Links?.length || 0) +
        (mod.Queries?.length || 0);
      for (const group of mod.groups || []) {
        if (group.is_table) subTableCount++;
        fieldCount += group.fields?.length || 0;
      }
    }
  }

  const langs = normalizeLanguageNames(raw);
  const catalogItems: LineageImpactItem[] = catalogs.map(c => ({
    moduleName: c.name,
    usages: [
      `${c.modules?.length || 0} 个模块：${(c.modules || []).map(m => m.name).join("、") || "暂无"}`
    ]
  }));

  const overviewCatalogs: OverviewCatalogItem[] = catalogs.map(c => ({
    rid: c.rid || "",
    name: c.name,
    modules: (c.modules || []).map(m => ({
      rid: m.rid || "",
      name: m.name,
      fieldCount: (m.groups || []).reduce(
        (sum, g) => sum + (g.fields?.length || 0),
        0
      )
    }))
  }));

  const card: LineageCardData = {
    kind: "overview",
    title: raw.name,
    subtitle: "当前账套结构概览",
    meta: [
      `${catalogs.length} 个业务空间`,
      `${moduleCount} 个模块`,
      `${subTableCount} 张明细子表`,
      `${fieldCount} 个字段`,
      `${dicts.length} 个业务字典`,
      `跨模块规则 ${ruleCount} 条`,
      `语种：${langs.join("、")}`
    ],
    upstreamTitle: "业务空间组成",
    upstreamSummary: `共 ${catalogs.length} 个业务空间，包含 ${moduleCount} 个业务模块`,
    upstreamModules: [],
    downstreamTitle: "各空间模块清单",
    downstreamSummary: "点击业务空间或模块名称可直接跳转定位",
    downstreamItems: catalogItems,
    catalogs: overviewCatalogs
  };

  const text = [
    `${card.title} 账套概览`,
    card.meta.join("｜"),
    ...catalogItems.map(i => `${i.moduleName}：${i.usages[0]}`)
  ].join("\n");

  return { text, card };
}

function findFieldInModule(
  mod: ModuleInfoDto,
  fieldNameOrPath: string
): { group: GroupInfoDto; field: FieldInfoDto; fullPath: string } | null {
  const lookup = normalizeAccountObjectName(fieldNameOrPath);
  const matches: Array<{
    group: GroupInfoDto;
    field: FieldInfoDto;
    fullPath: string;
  }> = [];
  for (const group of mod.groups || []) {
    for (const field of group.fields || []) {
      const fullPath = group.is_table
        ? `${mod.name}.${group.name}.${field.name}`
        : `${mod.name}.${field.name}`;
      if (
        [field.name, fullPath, `${mod.name}.${group.name}.${field.name}`].some(
          name => normalizeAccountObjectName(name) === lookup
        )
      ) {
        matches.push({ group, field, fullPath });
      }
    }
  }
  return matches.length === 1 ? matches[0] : null;
}

function buildFieldResult(
  group: GroupInfoDto,
  field: FieldInfoDto,
  fullPath: string,
  mod: ModuleInfoDto,
  index: AccountLineageIndex
): AnalysisResult {
  const upstreamEdges = index.edges.filter(
    e =>
      e.ownerLabel === fullPath ||
      (e.kind === "Fill" &&
        e.ownerModule === mod.name &&
        e.detail.includes(`到 ${fullPath}`))
  );
  const downstreamEdges = index.edges.filter(
    e => e.ownerLabel !== fullPath && e.targetPath === fullPath
  );

  const upstreamMods = [
    ...new Set(
      upstreamEdges.map(e => e.targetModule).filter(m => m && m !== mod.name)
    )
  ];
  const downstreamItems = groupEdgesByOwnerModule(downstreamEdges, index);

  const typeLabel =
    FIELD_TYPE_LABELS[field.data?.data_type] || field.data?.data_type || "字段";
  const attrs = field.data?.attributesList || [];
  const flags: string[] = [];
  if (attrs.includes("faNotNull")) flags.push("必填");
  if (field.edit?.read_only) flags.push("只读");
  if (field.data?.type === "Temporary") flags.push("虚拟计算字段");
  else if (field.data?.formula_class_name === "CalcField")
    flags.push("自动计算");
  else if (field.data?.formula_class_name === "StatisticField")
    flags.push("统计汇总");

  const meta = [
    group.is_table ? `明细子表「${group.name}」` : `主表单「${group.name}」`,
    field.data?.data_type === "dtFloat"
      ? `${typeLabel}（${field.data.scale ?? 2}位小数）`
      : typeLabel,
    ...flags
  ];

  const upstreamSummary = upstreamEdges.length
    ? upstreamMods.length
      ? `关联来源模块：${upstreamMods.join("、")}`
      : upstreamEdges[0].detail
    : "手工录入或本表默认维护，暂无跨模块带入";

  const downstreamSummary = downstreamItems.length
    ? `修改或删除该字段会影响 ${downstreamItems.length} 个模块：${downstreamItems.map(i => i.moduleName).join("、")}`
    : "暂无其他模块引用该字段，调整风险较低";

  const card: LineageCardData = {
    kind: "field",
    title: `${mod.name} · ${field.name}`,
    subtitle: `字段关联影响分析`,
    meta,
    upstreamTitle: "数据来源",
    upstreamSummary,
    upstreamModules: upstreamMods,
    downstreamTitle: `影响范围（${downstreamItems.length} 个模块）`,
    downstreamSummary,
    downstreamItems
  };

  const text = [
    `${card.title}（${meta.join("｜")}）`,
    `数据来源：${upstreamSummary}`,
    `影响范围：${downstreamSummary}`
  ].join("\n");

  return { text, card };
}

function buildModuleResult(
  mod: ModuleInfoDto,
  index: AccountLineageIndex
): AnalysisResult {
  const metaInfo = index.moduleByName.get(mod.name);
  const subTables = (mod.groups || []).filter(g => g.is_table);
  const totalFields = (mod.groups || []).reduce(
    (sum, g) => sum + (g.fields?.length || 0),
    0
  );

  const outbound = index.edges.filter(
    e =>
      e.ownerModule === mod.name &&
      e.targetModule &&
      e.targetModule !== mod.name
  );
  const inbound = index.edges.filter(
    e => e.ownerModule !== mod.name && e.targetModule === mod.name
  );

  const upstreamMods = [...new Set(outbound.map(e => e.targetModule))];
  const downstreamItems = groupEdgesByOwnerModule(inbound, index);

  const ruleTotal =
    (mod.Fills?.length || 0) +
    (mod.Links?.length || 0) +
    (mod.Queries?.length || 0) +
    (mod.advanced?.conditions_config?.config?.ifElseList?.length || 0);

  const meta = [
    metaInfo?.catalogName ? `空间：${metaInfo.catalogName}` : "当前空间",
    subTables.length
      ? `${mod.groups?.length || 0} 个页签/组（含 ${subTables.length} 个子表）`
      : `${mod.groups?.length || 0} 个表单组`,
    `${totalFields} 个字段`,
    ...(mod.title_field ? [`标题：${mod.title_field}`] : []),
    ...(ruleTotal ? [`内部/跨模块规则 ${ruleTotal} 条`] : [])
  ];

  const upstreamSummary = upstreamMods.length
    ? `从 ${upstreamMods.length} 个模块带入或关联数据：${upstreamMods.join("、")}`
    : "独立数据模块，暂无从其他模块自动带入的数据";

  const downstreamSummary = downstreamItems.length
    ? `被 ${downstreamItems.length} 个下游/关联模块引用`
    : "暂无其他模块引用本模块";

  const card: LineageCardData = {
    kind: "module",
    title: mod.name,
    subtitle: "模块关联影响分析",
    meta,
    upstreamTitle: `数据来源（${upstreamMods.length} 个模块）`,
    upstreamSummary,
    upstreamModules: upstreamMods,
    downstreamTitle: `被哪些模块使用（${downstreamItems.length} 个模块）`,
    downstreamSummary,
    downstreamItems
  };

  const text = [
    `${mod.name}（${meta.join("｜")}）`,
    `数据来源：${upstreamSummary}`,
    `关联影响：${downstreamSummary}${downstreamItems.length ? "（" + downstreamItems.map(i => `${i.moduleName}：${i.usages.join("/")}`).join("；") + "）" : ""}`
  ].join("\n");

  return { text, card };
}

/**
 * 解析当前设计器上下文与自然语言问句中的目标，返回结构化只读分析结果
 */
export function analyzeAccountQuestion(
  account: AccountDto,
  question: string,
  selection?: SelectionContext | null,
  currentModule?: ModuleInfoDto | null
): { text: string; card?: LineageCardData } {
  const raw = toRaw(account);
  const trimmed = question.trim();

  if (
    trimmed === "分析当前对象" ||
    /^(?:分析|查看|查询)?当前模块$/.test(trimmed)
  ) {
    if (!currentModule)
      return { text: "请先打开要分析的模块或告诉我它的名称。" };
    if (trimmed === "分析当前对象" && selection?.type === "field") {
      const matched = findFieldInModule(currentModule, selection.name);
      if (!matched)
        return { text: "请提供所选字段的完整路径，以确认字段所在的字段集。" };
      return buildFieldResult(
        matched.group,
        matched.field,
        matched.fullPath,
        currentModule,
        buildAccountLineage(raw)
      );
    }
    return buildModuleResult(currentModule, buildAccountLineage(raw));
  }

  const modules = findMatchedModules(raw, null, trimmed);
  const dictionaries = findMatchedDictionaries(raw, trimmed);
  if (!modules.length && !dictionaries.length) {
    return {
      text: "未在当前账套确认分析目标，请提供模块、字典名称或完整字段路径。"
    };
  }
  if (modules.length + dictionaries.length > 1) {
    const labels = [...modules, ...dictionaries].map(
      object => `${object.name}（${object.table_name}）`
    );
    return {
      text: `提到了多个分析目标：${labels.join("、")}。请确认要查看哪一个。`
    };
  }

  const index = buildAccountLineage(raw);
  const mod = modules[0];
  if (!mod) {
    const dictionary = dictionaries[0];
    const references = groupEdgesByOwnerModule(
      index.edges.filter(edge => edge.targetModule === dictionary.name),
      index
    );
    return {
      text: references.length
        ? `字典「${dictionary.name}」被以下模块引用：${references.map(item => item.moduleName).join("、")}。`
        : `当前账套的血缘索引中暂无模块引用字典「${dictionary.name}」。`
    };
  }

  const query = normalizeAccountObjectName(trimmed);
  for (const name of getAccountObjectNames(mod)) {
    const start = query.indexOf(`${name}.`);
    if (start < 0) continue;
    const suffix = query
      .slice(start + name.length + 1)
      .match(/^[\p{L}\p{N}_]+(?:\.[\p{L}\p{N}_]+)?/u)?.[0];
    const field = suffix && findFieldInModule(mod, `${mod.name}.${suffix}`);
    if (!field)
      return {
        text: `未确认「${mod.name}」中的目标字段，请核对完整字段路径。`
      };
    return buildFieldResult(
      field.group,
      field.field,
      field.fullPath,
      mod,
      index
    );
  }
  return buildModuleResult(mod, index);
}

/**
 * 执行原生 checkAccountVerify 并仅输出清晰汇总（不含冗长明细分条）
 */
export function runAccountVerificationReport(
  account: AccountDto
): VerificationSummary {
  const raw = toRaw(account);
  const verifyResult = AccountHelper.checkAccountVerify(raw);
  const categories: VerifyCategoryCount[] = [];
  let totalErrors = 0;
  let totalWarnings = 0;

  for (const [key, list] of Object.entries(verifyResult)) {
    const major = key as MajorCategoryType;
    let errors = 0;
    let warnings = 0;
    for (const item of list) {
      if (item.errLevel === "error") {
        errors++;
        totalErrors++;
      } else if (item.errLevel === "warning") {
        warnings++;
        totalWarnings++;
      }
    }
    categories.push({
      key: major,
      label: MajorCategoryTypeMappedDatas[major] || key,
      errors,
      warnings
    });
  }

  const reportText = [
    `${raw.name} 账套校验完成：共 ${totalErrors} 处错误、${totalWarnings} 处警告`,
    ...categories.map(c => `${c.label}：${c.errors} 错误 / ${c.warnings} 警告`)
  ].join("\n");

  return {
    totalErrors,
    totalWarnings,
    reportText,
    card: {
      accountName: raw.name,
      totalErrors,
      totalWarnings,
      categories
    }
  };
}

function classifyVerifyFixIssue(item: AccountCheckInfoDto): {
  strategy: VerifyFixStrategy;
  suggestion: string;
} {
  const msg = item.errMsg || "";
  if (msg.includes("空字符")) {
    return {
      strategy: "direct",
      suggestion: "可安全自动清理首尾多余空格并同步关联名称"
    };
  }
  if (
    msg.includes("没有完整定义") ||
    (item.type === "field-items" && msg.includes("完整"))
  ) {
    return {
      strategy: "manual",
      suggestion: "缺少具体业务条件或可选项意图，需补充配置或手动清理"
    };
  }
  if (msg.includes("重复")) {
    return {
      strategy: "ai",
      suggestion: "AI 核对同级对象后生成重命名方案并同步更新引用路径"
    };
  }
  if (
    msg.includes("源字段定义错误") ||
    msg.includes("目标字段") ||
    msg.includes("不存在") ||
    msg.includes("定义错误") ||
    msg.includes("定义无效") ||
    msg.includes("公式")
  ) {
    return {
      strategy: "ai",
      suggestion:
        "AI 对照目标模块现有字段与引用关系，推荐替换路径并输出修改对比"
    };
  }
  return {
    strategy: "manual",
    suggestion: "建议人工复核上下文或进入原生校验页确认修改方案"
  };
}

/**
 * 计算当前账套校验问题签名，用于判断缓存修复方案是否已过期
 */
export function computeVerifyFingerprint(account: AccountDto): string {
  const raw = toRaw(account);
  const verifyResult = AccountHelper.checkAccountVerify(raw);
  const parts: string[] = [];
  for (const [key, list] of Object.entries(verifyResult)) {
    for (const issue of list) {
      parts.push(
        `${key}|${issue.errLevel}|${issue.type}|${issue.errPath}|${issue.errValue ?? ""}|${issue.errMsg}`
      );
    }
  }
  return `${raw.name}::${parts.join(";;")}`;
}

/**
 * 基于真实原生校验结果构建「一键修复」两层分流预览清单（只读，不修改账套）
 */
export function buildVerifyFixPreview(
  account: AccountDto
): VerifyFixPreviewPlan {
  const raw = toRaw(account);
  const verifyResult = AccountHelper.checkAccountVerify(raw);
  const items: VerifyFixPreviewItem[] = [];
  let totalErrors = 0;
  let totalWarnings = 0;
  let directCount = 0;
  let aiCount = 0;
  let manualCount = 0;
  const fpParts: string[] = [];

  for (const [key, list] of Object.entries(verifyResult)) {
    const major = key as MajorCategoryType;
    const majorLabel = MajorCategoryTypeMappedDatas[major] || key;
    for (let idx = 0; idx < list.length; idx++) {
      const issue = list[idx];
      if (issue.errLevel === "error") totalErrors++;
      else if (issue.errLevel === "warning") totalWarnings++;

      fpParts.push(
        `${key}|${issue.errLevel}|${issue.type}|${issue.errPath}|${issue.errValue ?? ""}|${issue.errMsg}`
      );

      const { strategy, suggestion } = classifyVerifyFixIssue(issue);
      if (strategy === "direct") directCount++;
      else if (strategy === "ai") aiCount++;
      else manualCount++;

      const rawVal =
        issue.errValue !== null && issue.errValue !== undefined
          ? String(issue.errValue)
          : "";
      const isDirectTrim =
        strategy === "direct" && (issue.errMsg || "").includes("空字符");

      items.push({
        id: `${key}-${issue.rid || idx}-${idx}`,
        majorKey: major,
        objType: issue.type,
        level: issue.errLevel === "error" ? "error" : "warning",
        majorLabel,
        typeLabel: AccountCheckMappedTypeDatas[issue.type] || issue.type,
        path: issue.errPath || "(未指定路径)",
        value: rawVal || "-",
        rawValue: rawVal,
        ...(isDirectTrim
          ? {
              beforeValue: JSON.stringify(rawVal),
              afterValue: JSON.stringify(rawVal.trim())
            }
          : {}),
        msg: issue.errMsg || "",
        strategy,
        suggestion,
        checked: strategy !== "manual"
      });
    }
  }

  return {
    accountName: raw.name,
    totalErrors,
    totalWarnings,
    directCount,
    aiCount,
    manualCount,
    fingerprint: `${raw.name}::${fpParts.join(";;")}`,
    applied: false,
    items
  };
}
