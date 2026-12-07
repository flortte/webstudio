/* 将动作前后的账套变化整理为预览和回执可显示、可定位的差异项。 */
import type { AccountDto, FieldInfoDto, GroupInfoDto, ModuleInfoDto } from "@/model/account-model";
import type { ActionDiffChange, ActionDiffItem, AgentAction } from "@/utils/agent-executor-types";

function findMod(acc: AccountDto, name?: string): ModuleInfoDto | undefined {
  if (!name) return undefined;
  for (const cat of acc.catalogs || []) {
    const hit = (cat.modules || []).find(m => m.name === name);
    if (hit) return hit;
  }
  return undefined;
}

function findGroupAndField(
  mod: ModuleInfoDto | undefined,
  fieldName: string,
  groupName?: string
): { group?: GroupInfoDto; field?: FieldInfoDto } {
  if (!mod) return {};
  if (groupName) {
    const grp = (mod.groups || []).find(g => g.name === groupName);
    const fld = grp?.fields?.find(f => f.name === fieldName);
    return { group: grp, field: fld };
  }
  for (const grp of mod.groups || []) {
    const fld = grp.fields?.find(f => f.name === fieldName);
    if (fld) return { group: grp, field: fld };
  }
  return { group: mod.groups?.find(g => !g.is_table) || mod.groups?.[0] };
}

function fmtBool(v: boolean | undefined): string {
  return v ? "是" : "否";
}

function formatTextVal(v: unknown): string {
  if (v === undefined || v === null || v === "") return "空";
  const s = String(v);
  return s.length > 48 ? `${s.slice(0, 48)}…` : s;
}

function diffFieldEntities(beforeFld: FieldInfoDto | undefined, afterFld: FieldInfoDto | undefined): ActionDiffChange[] {
  if (!beforeFld || !afterFld) return [];
  const changes: ActionDiffChange[] = [];
  if (Boolean(beforeFld.disabled) !== Boolean(afterFld.disabled)) {
    changes.push({ label: "禁用", before: fmtBool(beforeFld.disabled), after: fmtBool(afterFld.disabled) });
  }
  if (Boolean(beforeFld.edit?.read_only) !== Boolean(afterFld.edit?.read_only)) {
    changes.push({ label: "只读", before: fmtBool(beforeFld.edit?.read_only), after: fmtBool(afterFld.edit?.read_only) });
  }
  const bReq = Boolean(beforeFld.data?.attributesList?.includes("faNotNull"));
  const aReq = Boolean(afterFld.data?.attributesList?.includes("faNotNull"));
  if (bReq !== aReq) {
    changes.push({ label: "必填", before: fmtBool(bReq), after: fmtBool(aReq) });
  }
  if ((beforeFld.edit?.visible ?? true) !== (afterFld.edit?.visible ?? true)) {
    changes.push({ label: "可见", before: fmtBool(beforeFld.edit?.visible ?? true), after: fmtBool(afterFld.edit?.visible ?? true) });
  }
  if ((beforeFld.edit?.enabled ?? true) !== (afterFld.edit?.enabled ?? true)) {
    changes.push({ label: "可编辑", before: fmtBool(beforeFld.edit?.enabled ?? true), after: fmtBool(afterFld.edit?.enabled ?? true) });
  }
  if (beforeFld.caption !== afterFld.caption) {
    changes.push({ label: "标题", before: formatTextVal(beforeFld.caption), after: formatTextVal(afterFld.caption) });
  }
  if (beforeFld.data?.data_type !== afterFld.data?.data_type) {
    changes.push({ label: "类型", before: formatTextVal(beforeFld.data?.data_type), after: formatTextVal(afterFld.data?.data_type) });
  }
  if (beforeFld.edit?.editor !== afterFld.edit?.editor) {
    changes.push({ label: "控件", before: formatTextVal(beforeFld.edit?.editor), after: formatTextVal(afterFld.edit?.editor) });
  }
  if ((beforeFld.data?.scale ?? 0) !== (afterFld.data?.scale ?? 0)) {
    changes.push({ label: "小数位", before: String(beforeFld.data?.scale ?? 0), after: String(afterFld.data?.scale ?? 0) });
  }
  if ((beforeFld.data?.size ?? 0) !== (afterFld.data?.size ?? 0)) {
    changes.push({ label: "长度", before: String(beforeFld.data?.size ?? 0), after: String(afterFld.data?.size ?? 0) });
  }
  if ((beforeFld.data?.formula?.formula || "") !== (afterFld.data?.formula?.formula || "")) {
    changes.push({
      label: "计算公式",
      before: formatTextVal(beforeFld.data?.formula?.formula),
      after: formatTextVal(afterFld.data?.formula?.formula)
    });
  }
  if ((beforeFld.edit?.link?.object_name || "") !== (afterFld.edit?.link?.object_name || "")) {
    changes.push({
      label: "关联目标",
      before: formatTextVal(beforeFld.edit?.link?.object_name),
      after: formatTextVal(afterFld.edit?.link?.object_name)
    });
  }
  if ((beforeFld.edit?.items?.items || "") !== (afterFld.edit?.items?.items || "") ||
      (beforeFld.edit?.items?.field_name || "") !== (afterFld.edit?.items?.field_name || "")) {
    changes.push({
      label: "下拉选项",
      before: formatTextVal(beforeFld.edit?.items?.field_name || beforeFld.edit?.items?.items),
      after: formatTextVal(afterFld.edit?.items?.field_name || afterFld.edit?.items?.items)
    });
  }
  return changes.slice(0, 6);
}

/**
 * 基于单个动作执行前后账套快照生成可展示的字段级变更对照与跳转坐标。
 */
export function buildActionDiffItem(
  beforeAcc: AccountDto,
  afterAcc: AccountDto,
  action: AgentAction,
  actionIndex: number
): ActionDiffItem {
  switch (action.type) {
    case "add_catalog": {
      const catalog = afterAcc.catalogs[afterAcc.catalogs.length - 1];
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: catalog.name,
        navKind: "account",
        catalogRid: catalog.rid,
        changes: [
          { label: "新增文件夹", after: catalog.name },
          ...catalog.modules.map(module => ({ label: "新增模块", after: module.name }))
        ]
      };
    }
    case "delete_catalog": {
      const catalogName = action.catalogName.trim();
      const catalog = beforeAcc.catalogs?.find(item => item.name === catalogName);
      const modules = catalog?.modules || [];
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: catalogName,
        navKind: "account",
        catalogRid: catalog?.rid,
        changes: [
          { label: "删除业务空间", before: catalogName },
          ...modules.map(module => ({ label: "删除模块", before: module.name }))
        ]
      };
    }
    case "update_field": {
      const bMod = findMod(beforeAcc, action.moduleName);
      const aMod = findMod(afterAcc, action.moduleName);
      const { group: bGrp, field: bFld } = findGroupAndField(bMod, action.fieldName, action.groupName);
      const { group: aGrp, field: aFld } = findGroupAndField(aMod, action.fieldName, action.groupName);
      const changes = diffFieldEntities(bFld, aFld);
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: `${action.moduleName}.${action.fieldName}`,
        navKind: "field",
        moduleName: action.moduleName,
        groupName: aGrp?.name || bGrp?.name || action.groupName,
        fieldName: action.fieldName,
        changes
      };
    }
    case "add_field": {
      const aMod = findMod(afterAcc, action.moduleName);
      const { group } = findGroupAndField(aMod, action.field.name, action.groupName);
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: `${action.moduleName}.${action.field.name}`,
        navKind: "field",
        moduleName: action.moduleName,
        groupName: group?.name || action.groupName,
        fieldName: action.field.name,
        changes: [
          {
            label: "新增字段",
            after: `${action.field.dataType || "dtString"} · ${action.field.column}`
          }
        ]
      };
    }
    case "delete_field": {
      const bMod = findMod(beforeAcc, action.moduleName);
      const { group } = findGroupAndField(bMod, action.fieldName, action.groupName);
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: `${action.moduleName}.${action.fieldName}`,
        navKind: "group",
        moduleName: action.moduleName,
        groupName: group?.name || action.groupName,
        fieldName: action.fieldName,
        changes: [{ label: "删除字段", before: action.fieldName }]
      };
    }
    case "update_group": {
      const bMod = findMod(beforeAcc, action.moduleName);
      const aMod = findMod(afterAcc, action.moduleName);
      const bGrp = bMod?.groups?.find(g => g.name === action.groupName);
      const aGrp = aMod?.groups?.find(g => g.name === action.groupName);
      const changes: ActionDiffChange[] = [];
      if (bGrp && aGrp) {
        if (Boolean(bGrp.disabled) !== Boolean(aGrp.disabled)) {
          changes.push({ label: "禁用", before: fmtBool(bGrp.disabled), after: fmtBool(aGrp.disabled) });
        }
        if ((bGrp.edit?.visible ?? true) !== (aGrp.edit?.visible ?? true)) {
          changes.push({ label: "可见", before: fmtBool(bGrp.edit?.visible ?? true), after: fmtBool(aGrp.edit?.visible ?? true) });
        }
        if (bGrp.caption !== aGrp.caption) {
          changes.push({ label: "标题", before: formatTextVal(bGrp.caption), after: formatTextVal(aGrp.caption) });
        }
      }
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: `${action.moduleName}.${action.groupName}`,
        navKind: "group",
        moduleName: action.moduleName,
        groupName: action.groupName,
        changes
      };
    }
    case "update_module": {
      const bMod = findMod(beforeAcc, action.moduleName);
      const aMod = findMod(afterAcc, action.moduleName);
      const changes: ActionDiffChange[] = [];
      if (bMod && aMod) {
        if (Boolean(bMod.disabled) !== Boolean(aMod.disabled)) {
          changes.push({ label: "禁用", before: fmtBool(bMod.disabled), after: fmtBool(aMod.disabled) });
        }
        if (bMod.caption !== aMod.caption) {
          changes.push({ label: "标题", before: formatTextVal(bMod.caption), after: formatTextVal(aMod.caption) });
        }
        if (bMod.title_field !== aMod.title_field) {
          changes.push({ label: "标题字段", before: formatTextVal(bMod.title_field), after: formatTextVal(aMod.title_field) });
        }
      }
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: action.moduleName,
        navKind: "module",
        moduleName: action.moduleName,
        changes
      };
    }
    case "update_dictionary_field":
    case "add_dictionary_field":
    case "delete_dictionary_field": {
      const fName = action.type === "add_dictionary_field" ? action.field.name : action.fieldName;
      const bDict = (beforeAcc.dictionaries || []).find(d => d.name === action.dictionaryName);
      const aDict = (afterAcc.dictionaries || []).find(d => d.name === action.dictionaryName);
      const bFld = bDict?.fields?.find(f => f.name === fName);
      const aFld = aDict?.fields?.find(f => f.name === fName);
      const changes =
        action.type === "update_dictionary_field"
          ? diffFieldEntities(bFld, aFld)
          : action.type === "add_dictionary_field"
            ? [{ label: "新增字典字段", after: `${fName} · ${action.field.column}` }]
            : [{ label: "删除字典字段", before: fName }];
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: `${action.dictionaryName}.${fName}`,
        navKind: "dict_field",
        dictionaryName: action.dictionaryName,
        fieldName: fName,
        changes
      };
    }
    case "update_dictionary":
    case "add_dictionary":
    case "delete_dictionary": {
      const dictName = action.type === "add_dictionary" ? action.dictionary.name : action.dictionaryName;
      const bDict = (beforeAcc.dictionaries || []).find(d => d.name === dictName);
      const aDict = (afterAcc.dictionaries || []).find(d => d.name === dictName);
      const changes: ActionDiffChange[] = [];
      if (action.type === "update_dictionary" && bDict && aDict) {
        if (Boolean(bDict.disabled) !== Boolean(aDict.disabled)) {
          changes.push({ label: "禁用", before: fmtBool(bDict.disabled), after: fmtBool(aDict.disabled) });
        }
        if (bDict.caption !== aDict.caption) {
          changes.push({ label: "标题", before: formatTextVal(bDict.caption), after: formatTextVal(aDict.caption) });
        }
      } else if (action.type === "add_dictionary") {
        changes.push({ label: "新增字典", after: dictName });
      } else if (action.type === "delete_dictionary") {
        changes.push({ label: "删除字典", before: dictName });
      }
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: dictName,
        navKind: "dictionary",
        dictionaryName: dictName,
        changes
      };
    }
    case "upsert_fill":
    case "delete_fill": {
      const ruleName = action.type === "upsert_fill" ? action.fill.name : action.fillName;
      const bRule = findMod(beforeAcc, action.moduleName)?.Fills?.find(r => r.name === ruleName);
      const aRule = findMod(afterAcc, action.moduleName)?.Fills?.find(r => r.name === ruleName);
      const changes: ActionDiffChange[] = [];
      if (action.type === "delete_fill") {
        changes.push({ label: "删除填充规则", before: ruleName });
      } else if (!bRule) {
        changes.push({
          label: "新增填充规则",
          after: `${action.fill.propertiesClassName} · ${aRule?.properties?.output?.length ?? 0} 列输出`
        });
      } else {
        const bCols = bRule.properties?.output?.length ?? 0;
        const aCols = aRule?.properties?.output?.length ?? 0;
        if (bCols !== aCols) changes.push({ label: "输出列数", before: String(bCols), after: String(aCols) });
        if ((bRule.properties?.sql || "") !== (aRule?.properties?.sql || "")) {
          changes.push({
            label: "SQL脚本",
            before: `${(bRule.properties?.sql || "").length} 字符`,
            after: `${(aRule?.properties?.sql || "").length} 字符`
          });
        }
        if ((bRule.properties?.conditions || "") !== (aRule?.properties?.conditions || "")) {
          changes.push({ label: "填充条件", before: formatTextVal(bRule.properties?.conditions), after: formatTextVal(aRule?.properties?.conditions) });
        }
      }
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: `${action.moduleName}.${ruleName}`,
        navKind: "fill",
        moduleName: action.moduleName,
        changes
      };
    }
    case "upsert_query":
    case "delete_query": {
      const ruleName = action.type === "upsert_query" ? action.query.name : action.queryName;
      const bRule = findMod(beforeAcc, action.moduleName)?.Queries?.find(r => r.name === ruleName);
      const aRule = findMod(afterAcc, action.moduleName)?.Queries?.find(r => r.name === ruleName);
      const changes: ActionDiffChange[] = [];
      if (action.type === "delete_query") {
        changes.push({ label: "删除查询规则", before: ruleName });
      } else if (!bRule) {
        changes.push({ label: "新增关联查询", after: `${action.query.targetModule} · ${aRule?.properties?.output?.length ?? 0} 列` });
      } else {
        const bCols = bRule.properties?.output?.length ?? 0;
        const aCols = aRule?.properties?.output?.length ?? 0;
        if (bCols !== aCols) changes.push({ label: "输出列数", before: String(bCols), after: String(aCols) });
        if ((bRule.properties?.sql || "") !== (aRule?.properties?.sql || "")) {
          changes.push({
            label: "SQL脚本",
            before: `${(bRule.properties?.sql || "").length} 字符`,
            after: `${(aRule?.properties?.sql || "").length} 字符`
          });
        }
      }
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: `${action.moduleName}.${ruleName}`,
        navKind: "query",
        moduleName: action.moduleName,
        changes
      };
    }
    case "upsert_link":
    case "delete_link": {
      const ruleName = action.type === "upsert_link" ? action.link.name : action.linkName;
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: `${action.moduleName}.${ruleName}`,
        navKind: "link",
        moduleName: action.moduleName,
        changes:
          action.type === "delete_link"
            ? [{ label: "删除跳转链接", before: ruleName }]
            : [{ label: "关联模块", after: action.link.targetModule }]
      };
    }
    case "rename_object": {
      const parts = action.oldPath.split(".");
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: action.oldPath,
        navKind: action.scope === "dictionary" ? "dictionary" : "module",
        ...(action.scope === "dictionary" ? { dictionaryName: action.newName } : { moduleName: action.scope === "module" ? action.newName : parts[0] }),
        changes: [{ label: "重命名", before: action.oldPath, after: action.newName }]
      };
    }
    default: {
      const modName = "moduleName" in action ? action.moduleName : action.type === "add_module" ? action.module.name : undefined;
      return {
        actionIndex,
        actionType: action.type,
        targetLabel: modName || "当前账套",
        navKind: modName ? "module" : "account",
        ...(modName ? { moduleName: modName } : {}),
        changes: []
      };
    }
  }
}
