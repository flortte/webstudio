/* 定义并执行直连与平台共用的五个只读工具，查询当前账套并生成工具轨迹摘要。 */
import { toRaw } from "vue";
import type { AccountDto } from "@/model/account-model";
import { serializeDictionaryDetail, serializeModuleDetail } from "@/utils/agent-account-context";
import { getAccountObjectNames, normalizeAccountObjectName } from "@/utils/agent-account-matching";
import { buildAccountLineage, buildVerifyFixPreview } from "@/utils/agent-lineage";

interface OpenAIToolDef {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export const AGENT_SCHEMA_TOOLS: OpenAIToolDef[] = [
  {
    type: "function",
    function: {
      name: "search_schema",
      description:
        "在当前账套中按关键词检索业务空间、模块、字段、字典和规则。业务空间结果包含下属模块。",
      parameters: {
        type: "object",
        properties: {
          keyword: {
            type: "string",
            description: "单个搜索关键词（与 keywords 二选一或共用）"
          },
          keywords: {
            type: "array",
            items: { type: "string" },
            description:
              "传入由本轮需求推导出的多个替代检索词"
          },
          scope: {
            type: "string",
            enum: ["all", "catalog", "module", "dictionary", "field", "rule"],
            description: "限定检索范围，默认 all"
          }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_module_detail",
      description:
        "读取指定模块的完整无截断稀疏定义（包含全部字段、完整规则输出与全部条件规则动作）。",
      parameters: {
        type: "object",
        properties: {
          moduleName: {
            type: "string",
            description: "模块名称或物理表名"
          },
          groupName: {
            type: "string",
            description: "可选，仅返回指定字段组名称"
          },
          detailMode: {
            type: "string",
            enum: ["full", "summary"],
            description:
              "可选：仅作只读核对/多模块排查建议传 summary（字段精简、SQL与规则输出保留截断摘要，大幅节省上下文）；需要修改大规则、长 SQL 或查看完整列表时传 full（默认 full）"
          }
        },
        required: ["moduleName"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_dictionary_detail",
      description:
        "读取指定业务字典的完整无截断定义与全部字段列表（用于关联 ButtonEdit/ComboBox 或检查/修改字典字段）。",
      parameters: {
        type: "object",
        properties: {
          dictionaryName: {
            type: "string",
            description: "业务字典名称或物理表名"
          }
        },
        required: ["dictionaryName"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_lineage",
      description:
        "查询指定模块、字段或业务字典在当前账套中的全部上下游引用关系（填充、链接、查询、条件规则、公式统计、字典关联等）。",
      parameters: {
        type: "object",
        properties: {
          targetName: {
            type: "string",
            description: "当前账套的模块名、字典名或完整字段路径"
          }
        },
        required: ["targetName"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_verify_issues",
      description:
        "获取当前账套原生 checkAccountVerify 的逐条报错与警告明细（含路径、错误值、错误信息及建议修复策略）。当用户询问校验报错有哪些、解读某条报错或要求修复特定校验报错时必须先调用此工具。",
      parameters: {
        type: "object",
        properties: {
          level: {
            type: "string",
            enum: ["all", "error", "warning"],
            description: "筛选级别，默认 all（仅看报错可传 error）"
          },
          moduleName: {
            type: "string",
            description: "可选，限定问题路径中的模块关键词"
          },
          keyword: {
            type: "string",
            description: "可选，按报错信息或字段关键字过滤"
          }
        }
      }
    }
  }
];

function includesKeyword(target: string | undefined | null, keyword: string): boolean {
  return Boolean(keyword && normalizeAccountObjectName(target).includes(keyword));
}

function includesAnyKeyword(target: string | undefined | null, keywords: string[]): boolean {
  return keywords.some(keyword => includesKeyword(target, keyword));
}

export function executeAccountSchemaTool(
  account: AccountDto,
  toolName: string,
  rawArgs: Record<string, unknown>
): Record<string, unknown> {
  const raw = toRaw(account);
  const allModules = (raw.catalogs || []).flatMap(cat =>
    (cat.modules || []).map(mod => ({ catalog: cat.name, mod }))
  );
  const allDicts = raw.dictionaries || [];

  if (toolName === "search_schema") {
    const rawList: string[] = [];
    if (typeof rawArgs.keyword === "string" && rawArgs.keyword.trim()) {
      rawList.push(rawArgs.keyword.trim());
    }
    if (Array.isArray(rawArgs.keywords)) {
      for (const item of rawArgs.keywords) {
        if (typeof item === "string" && item.trim()) rawList.push(item.trim());
      }
    }
    const keywords = [...new Set(rawList)];
    const scope = typeof rawArgs.scope === "string" ? rawArgs.scope : "all";
    if (!keywords.length) {
      return { error: "keyword 或 keywords 至少提供一个非空词" };
    }
    const kwLowers = keywords.map(normalizeAccountObjectName);
    const matchedCatalogs = (scope === "all" || scope === "catalog")
      ? (raw.catalogs || [])
        .filter(catalog => includesAnyKeyword(catalog.name, kwLowers) || includesAnyKeyword(catalog.caption, kwLowers))
        .map(catalog => ({ name: catalog.name, caption: catalog.caption, modules: (catalog.modules || []).map(module => module.name) }))
      : [];

    const matchedModules: Array<Record<string, unknown>> = [];
    const matchedFields: Array<Record<string, unknown>> = [];
    const matchedDictionaries: Array<Record<string, unknown>> = [];
    const matchedDictFields: Array<Record<string, unknown>> = [];
    const matchedRules: Array<Record<string, unknown>> = [];
    const seenFields = new Set<string>();
    const seenRules = new Set<string>();

    if (scope === "all" || scope === "module" || scope === "field" || scope === "rule") {
      for (const { catalog, mod } of allModules) {
        if (
          (scope === "all" || scope === "module") &&
          (includesAnyKeyword(mod.name, kwLowers) ||
            includesAnyKeyword(mod.caption, kwLowers) ||
            includesAnyKeyword(mod.table_name, kwLowers))
        ) {
          matchedModules.push({
            catalog,
            name: mod.name,
            table: mod.table_name,
            disabled: Boolean(mod.disabled),
            groups: (mod.groups || []).map(g => g.name)
          });
        }
        if (scope === "all" || scope === "field" || scope === "module") {
          for (const g of mod.groups || []) {
            for (const f of g.fields || []) {
              const transValues = f.languages ? Object.values(f.languages) : [];
              const hit =
                includesAnyKeyword(f.name, kwLowers) ||
                includesAnyKeyword(f.caption, kwLowers) ||
                includesAnyKeyword(f.data?.field_name, kwLowers) ||
                includesAnyKeyword(f.edit?.link?.object_name, kwLowers) ||
                includesAnyKeyword(f.edit?.items?.items, kwLowers) ||
                includesAnyKeyword(f.data?.formula?.formula, kwLowers) ||
                transValues.some(v => typeof v === "string" && includesAnyKeyword(v, kwLowers));
              if (hit) {
                const fKey = `${mod.name}::${g.name}::${f.name}`;
                if (!seenFields.has(fKey)) {
                  seenFields.add(fKey);
                  matchedFields.push({
                    module: mod.name,
                    group: g.name,
                    isTable: Boolean(g.is_table),
                    name: f.name,
                    column: f.data?.field_name || "",
                    dataType: f.data?.data_type || "dtString",
                    ...(f.disabled ? { disabled: true } : {}),
                    ...(f.edit?.read_only ? { readOnly: true } : {}),
                    ...(f.data?.attributesList?.includes("faNotNull") ? { required: true } : {})
                  });
                }
              }
            }
          }
        }
        if (scope === "all" || scope === "rule") {
          for (const r of mod.Fills || []) {
            const outputMatch = (r.properties?.output || []).some(
              o =>
                includesAnyKeyword(o.source_field, kwLowers) ||
                includesAnyKeyword(o.dest_field, kwLowers)
            );
            if (includesAnyKeyword(r.name, kwLowers) || outputMatch) {
              const k = `${mod.name}::fill::${r.name}`;
              if (!seenRules.has(k)) {
                seenRules.add(k);
                matchedRules.push({ module: mod.name, kind: "fill", name: r.name });
              }
            }
          }
          for (const r of mod.Links || []) {
            if (
              includesAnyKeyword(r.name, kwLowers) ||
              includesAnyKeyword(r.properties?.module, kwLowers) ||
              includesAnyKeyword(r.properties?.field_name, kwLowers)
            ) {
              const k = `${mod.name}::link::${r.name}`;
              if (!seenRules.has(k)) {
                seenRules.add(k);
                matchedRules.push({ module: mod.name, kind: "link", name: r.name });
              }
            }
          }
          for (const r of mod.Queries || []) {
            const outputMatch = (r.properties?.output || []).some(
              o => includesAnyKeyword(o.name, kwLowers) || includesAnyKeyword(o.field_name, kwLowers)
            );
            if (
              includesAnyKeyword(r.name, kwLowers) ||
              includesAnyKeyword(r.properties?.data_link?.module, kwLowers) ||
              outputMatch
            ) {
              const k = `${mod.name}::query::${r.name}`;
              if (!seenRules.has(k)) {
                seenRules.add(k);
                matchedRules.push({ module: mod.name, kind: "query", name: r.name });
              }
            }
          }
          for (const r of mod.advanced?.conditions_config?.config?.ifElseList || []) {
            if (includesAnyKeyword(r.name, kwLowers)) {
              const k = `${mod.name}::cond::${r.name}`;
              if (!seenRules.has(k)) {
                seenRules.add(k);
                matchedRules.push({ module: mod.name, kind: "condition", name: r.name });
              }
            }
          }
        }
      }
    }

    if (scope === "all" || scope === "dictionary" || scope === "field") {
      for (const dict of allDicts) {
        if (
          (scope === "all" || scope === "dictionary") &&
          (includesAnyKeyword(dict.name, kwLowers) ||
            includesAnyKeyword(dict.caption, kwLowers) ||
            includesAnyKeyword(dict.table_name, kwLowers))
        ) {
          matchedDictionaries.push({
            name: dict.name,
            table: dict.table_name,
            disabled: Boolean(dict.disabled),
            fieldCount: (dict.fields || []).length
          });
        }
        if (scope === "all" || scope === "field" || scope === "dictionary") {
          for (const f of dict.fields || []) {
            if (
              includesAnyKeyword(f.name, kwLowers) ||
              includesAnyKeyword(f.caption, kwLowers) ||
              includesAnyKeyword(f.data?.field_name, kwLowers)
            ) {
              matchedDictFields.push({
                dictionary: dict.name,
                name: f.name,
                column: f.data?.field_name || "",
                dataType: f.data?.data_type || "dtString",
                ...(f.disabled ? { disabled: true } : {})
              });
            }
          }
        }
      }
    }

    return {
      keywords,
      catalogs: matchedCatalogs,
      modules: matchedModules,
      fields: matchedFields,
      totalFieldHits: matchedFields.length,
      dictionaries: matchedDictionaries,
      dictionaryFields: matchedDictFields,
      rules: matchedRules
    };
  }

  if (toolName === "get_module_detail") {
    const moduleName = typeof rawArgs.moduleName === "string" ? rawArgs.moduleName.trim() : "";
    const groupName = typeof rawArgs.groupName === "string" ? rawArgs.groupName.trim() : "";
    if (!moduleName) return { error: "moduleName 不能为空" };
    const lookup = normalizeAccountObjectName(moduleName);
    const matches = allModules.filter(({ mod }) => getAccountObjectNames(mod).has(lookup));
    if (matches.length > 1) {
      return {
        error: `「${moduleName}」匹配多个模块，请提供唯一的模块名称或表名`,
        candidates: matches.map(({ catalog, mod }) => ({ catalog, name: mod.name, table: mod.table_name }))
      };
    }
    const hit = matches[0];
    if (!hit) {
      return {
        error: `未找到模块「${moduleName}」`,
        candidates: allModules
          .filter(x => includesKeyword(x.mod.name, lookup))
          .map(x => x.mod.name)
      };
    }
    const isSummary = rawArgs.detailMode === "summary";
    const detail = serializeModuleDetail(hit.mod, { full: !isSummary });
    if (groupName) {
      detail.groups = detail.groups.filter(
        g => g.name === groupName || g.caption === groupName
      );
    }
    return { catalog: hit.catalog, module: detail };
  }

  if (toolName === "get_dictionary_detail") {
    const dictionaryName =
      typeof rawArgs.dictionaryName === "string" ? rawArgs.dictionaryName.trim() : "";
    if (!dictionaryName) return { error: "dictionaryName 不能为空" };
    const lookup = normalizeAccountObjectName(dictionaryName);
    const matches = allDicts.filter(dict => getAccountObjectNames(dict).has(lookup));
    if (matches.length > 1) {
      return {
        error: `「${dictionaryName}」匹配多个字典，请提供唯一的字典名称或表名`,
        candidates: matches.map(dict => ({ name: dict.name, table: dict.table_name }))
      };
    }
    const hit = matches[0];
    if (!hit) {
      return {
        error: `未找到业务字典「${dictionaryName}」`,
        candidates: allDicts
          .filter(d => includesKeyword(d.name, lookup))
          .map(d => d.name)
      };
    }
    return { dictionary: serializeDictionaryDetail(hit, { full: true }) };
  }

  if (toolName === "get_lineage") {
    const targetName = typeof rawArgs.targetName === "string" ? rawArgs.targetName.trim() : "";
    if (!targetName) return { error: "targetName 不能为空" };
    const lookup = normalizeAccountObjectName(targetName);
    const objects = [...allModules.map(({ mod }) => mod), ...allDicts];
    const matches = objects.filter(object => getAccountObjectNames(object).has(lookup));
    const [ownerPart, ...fieldParts] = lookup.split(".");
    const fieldMatches: string[][] = [];
    if (fieldParts.length) {
      const requestedField = fieldParts.join(".");
      for (const { mod } of allModules) {
        if (!getAccountObjectNames(mod).has(ownerPart)) continue;
        for (const group of mod.groups || []) {
          for (const field of group.fields || []) {
            const qualified = `${group.name}.${field.name}`;
            const names = group.is_table ? [qualified] : [field.name, qualified];
            if (names.some(name => normalizeAccountObjectName(name) === requestedField)) {
              fieldMatches.push(names.map(name => `${mod.name}.${name}`));
            }
          }
        }
      }
      for (const dict of allDicts) {
        if (!getAccountObjectNames(dict).has(ownerPart)) continue;
        for (const field of dict.fields || []) {
          if (normalizeAccountObjectName(field.name) === requestedField) fieldMatches.push([`${dict.name}.${field.name}`]);
        }
      }
    }
    const candidates = [...matches.map(object => object.name), ...fieldMatches.map(paths => paths[0])];
    if (!candidates.length) return { error: `未找到血缘目标「${targetName}」，请用 search_schema 核对` };
    if (candidates.length > 1) return { error: `「${targetName}」匹配多个血缘目标，请确认完整名称`, candidates };

    const index = buildAccountLineage(raw);
    const objectName = matches[0]?.name;
    const paths = new Set(fieldMatches[0] || []);
    const related = objectName
      ? index.edges.filter(e => e.ownerModule === objectName || e.targetModule === objectName)
      : index.edges.filter(e => paths.has(e.ownerLabel) || paths.has(e.targetPath));
    return {
      targetName: candidates[0],
      edgeCount: related.length,
      edges: related.map(e => ({
        kind: e.kind,
        ownerModule: e.ownerModule,
        targetModule: e.targetModule,
        targetPath: e.targetPath,
        detail: e.detail
      }))
    };
  }

  if (toolName === "get_verify_issues") {
    const level =
      rawArgs.level === "error" || rawArgs.level === "warning"
        ? rawArgs.level
        : "all";
    const moduleName =
      typeof rawArgs.moduleName === "string" ? rawArgs.moduleName.trim() : "";
    const keyword =
      typeof rawArgs.keyword === "string" ? rawArgs.keyword.trim() : "";
    const plan = buildVerifyFixPreview(raw);
    const modLower = normalizeAccountObjectName(moduleName);
    const kwLower = normalizeAccountObjectName(keyword);
    const filtered = plan.items.filter(item => {
      if (level !== "all" && item.level !== level) return false;
      if (modLower && !includesKeyword(item.path, modLower)) return false;
      if (
        kwLower &&
        !includesKeyword(item.path, kwLower) &&
        !includesKeyword(item.value, kwLower) &&
        !includesKeyword(item.msg, kwLower) &&
        !includesKeyword(item.typeLabel, kwLower)
      ) {
        return false;
      }
      return true;
    });
    return {
      accountName: plan.accountName,
      totalErrors: plan.totalErrors,
      totalWarnings: plan.totalWarnings,
      filteredCount: filtered.length,
      summaryCounts: {
        direct: plan.directCount,
        ai: plan.aiCount,
        manual: plan.manualCount
      },
      issues: filtered.map((item, idx) => ({
        index: idx + 1,
        id: item.id,
        level: item.level,
        category: item.majorLabel,
        type: item.typeLabel,
        path: item.path,
        value: item.value,
        msg: item.msg,
        fixStrategy: item.strategy,
        suggestion: item.suggestion
      }))
    };
  }

  return { error: `未知工具：${toolName}` };
}

export function formatToolStageLabel(toolName: string, args: Record<string, unknown>): string {
  if (toolName === "search_schema") {
    const kws = Array.isArray(args.keywords)
      ? args.keywords.filter((v): v is string => typeof v === "string" && Boolean(v.trim()))
      : [];
    const label = kws.length ? kws.join(" / ") : String(args.keyword || "");
    return `检索账套：${label}`;
  }
  if (toolName === "get_module_detail") {
    const modeTag = args.detailMode === "summary" ? "（精简）" : "";
    return `读取模块：${String(args.moduleName || "")}${modeTag}`;
  }
  if (toolName === "get_dictionary_detail") {
    return `读取字典：${String(args.dictionaryName || "")}`;
  }
  if (toolName === "get_lineage") {
    return `查询引用：${String(args.targetName || "")}`;
  }
  if (toolName === "get_verify_issues") {
    return "读取账套校验明细";
  }
  return `调用工具：${toolName}`;
}

export function summarizeToolTraceResult(
  toolName: string,
  args: Record<string, unknown>,
  result: Record<string, unknown>
): string {
  if (typeof result.error === "string" && result.error) {
    return result.error;
  }
  if (toolName === "search_schema") {
    const catalogs = Array.isArray(result.catalogs) ? result.catalogs.length : 0;
    const mods = Array.isArray(result.modules) ? result.modules.length : 0;
    const fields = typeof result.totalFieldHits === "number" ? result.totalFieldHits : 0;
    const rules = Array.isArray(result.rules) ? result.rules.length : 0;
    const dicts = Array.isArray(result.dictionaries) ? result.dictionaries.length : 0;
    return `命中 ${catalogs} 业务空间 / ${mods} 模块 / ${fields} 字段 / ${dicts} 字典 / ${rules} 规则`;
  }
  if (toolName === "get_module_detail") {
    const mod = result.module as { groups?: unknown[]; fills?: unknown[]; queries?: unknown[] } | undefined;
    const grpCnt = Array.isArray(mod?.groups) ? mod.groups.length : 0;
    const mode = args.detailMode === "summary" ? "summary" : "full";
    return `${mode} · ${grpCnt} 字段组`;
  }
  if (toolName === "get_dictionary_detail") {
    const dict = result.dictionary as { fields?: unknown[] } | undefined;
    const fCnt = Array.isArray(dict?.fields) ? dict.fields.length : 0;
    return `${fCnt} 个字段`;
  }
  if (toolName === "get_lineage") {
    const cnt = typeof result.edgeCount === "number" ? result.edgeCount : 0;
    return `${cnt} 条引用`;
  }
  if (toolName === "get_verify_issues") {
    const cnt = typeof result.filteredCount === "number" ? result.filteredCount : 0;
    return `返回 ${cnt} 条校验记录`;
  }
  return "完成";
}
