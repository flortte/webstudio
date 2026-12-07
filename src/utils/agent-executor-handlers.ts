/* 把每种结构化动作分派到相应处理逻辑，在账套副本上更新结构、字段和规则。 */
import {
  CatalogInfoDto,
  ConditionalResponderDto,
  ConditionsConfigDto,
  DictionariesInfoDto,
  EmbeddedDto,
  ExecuteConditionsDto,
  FillInfoDto,
  FillPropertiesOutputModelDto,
  IfConditionsDto,
  IfElseConfigDto,
  LinkInfoDto,
  ModuleInfoDto,
  QueryInfoDto,
  QueryPropertiesOutputModelDto,
  type AccountDto
} from "@/model/account-model";
import {
  BehaviorPropertiesDto,
  GroupEditPropertiesDto,
  GroupSearchPropertiesDto,
  GroupViewPropertiesDto,
  ImageInfoDto,
  ImageTextInfoDto
} from "@/model/properties-model";
import { AccountHelper } from "@/utils/account-helper";
import {
  buildAccountLineage,
  type AccountLineageIndex
} from "@/utils/agent-lineage";
import { buildManifestCatalog, fieldTypes } from "@/utils/agent-manifest";
import {
  GROUP_SYSTEM_FIELD_SET,
  IDENTIFIER_RE,
  MODULE_SYSTEM_FIELD_SET,
  PreflightBlockError,
  VALID_EDITORS_BY_TYPE,
  isDataTypeConversionCompatible,
  makeBlock,
  type AgentAction,
  type ConditionRuleSpec,
  type FieldUpdatePatch,
  type PendingRename
} from "@/utils/agent-executor-types";
import {
  applyCascadeRename,
  applyFieldAttributes,
  applyFieldExtendedProps,
  applyFieldFormulaAndControl,
  applyRuleButton,
  assignDefined,
  buildGroupFromSpec,
  buildRuleParams,
  collectRuleReferencesToTarget,
  collectUsedTableNames,
  deleteModuleRule,
  ensureEditorDefaults,
  findModuleLocation,
  hasFieldNameConflict,
  hydrateNewField,
  isFieldComputedOrVirtual,
  normalizeLanguageCodes,
  populateAccountLanguages,
  requireModuleField,
  requireModuleLocation,
  syncModuleLanguages,
  syncNodeLanguages,
  trimVerifyWhitespace,
  validateFieldConfiguration,
  validateNewFieldSpec
} from "@/utils/agent-executor-helpers";

interface ActionExecCtx {
  next: AccountDto;
  actionIndex: number;
  langCodes: string[];
  lineage: AccountLineageIndex;
  touchedPaths: Set<string>;
  touchedModules: Set<string>;
  touchedFormulaPaths: Set<string>;
}

function formatPatchSuffix(parts: string[]): string {
  if (!parts.length) return "";
  const shown = parts.slice(0, 4).join("、");
  return `（${shown}${parts.length > 4 ? "等" : ""}）`;
}

function summarizeContainerPatch(patch: {
  caption?: string;
  disabled?: boolean;
  visible?: boolean;
  enabled?: boolean;
  readOnly?: boolean;
  expanded?: boolean;
  columns?: number;
  titleField?: string;
  advanceSearch?: boolean;
  translations?: Record<string, string>;
}): string {
  const parts: string[] = [];
  if (patch.disabled !== undefined) parts.push(patch.disabled ? "设为禁用" : "解除禁用");
  if (patch.visible !== undefined) parts.push(patch.visible ? "设为显示" : "设为隐藏");
  if (patch.readOnly !== undefined) parts.push(patch.readOnly ? "设为只读" : "取消只读");
  if (patch.enabled !== undefined) parts.push(patch.enabled ? "允许编辑" : "禁止编辑");
  if (patch.expanded !== undefined) parts.push(patch.expanded ? "默认展开" : "默认折叠");
  if (patch.caption !== undefined) parts.push(`标题→「${patch.caption.trim()}」`);
  if (patch.columns !== undefined) parts.push(`${patch.columns}列布局`);
  if (patch.titleField !== undefined) parts.push(`标题字段→「${patch.titleField}」`);
  if (patch.advanceSearch !== undefined) parts.push(patch.advanceSearch ? "开启高级查询" : "关闭高级查询");
  if (patch.translations) parts.push("多语种译文");
  return formatPatchSuffix(parts);
}

function summarizeFieldPatch(patch: FieldUpdatePatch): string {
  const parts: string[] = [];
  if (patch.disabled !== undefined) parts.push(patch.disabled ? "设为禁用" : "解除禁用");
  if (patch.readOnly !== undefined) parts.push(patch.readOnly ? "设为只读" : "取消只读");
  if (patch.required !== undefined) parts.push(patch.required ? "设为必填" : "取消必填");
  if (patch.visible !== undefined) parts.push(patch.visible ? "设为显示" : "设为隐藏");
  if (patch.enabled !== undefined) parts.push(patch.enabled ? "允许编辑" : "禁止编辑");
  if (patch.unique !== undefined) parts.push(patch.unique ? "设为唯一" : "取消唯一");
  if (patch.indexed !== undefined) parts.push(patch.indexed ? "建索引" : "取消索引");
  if (patch.notZero !== undefined) parts.push(patch.notZero ? "设为非零" : "允许为零");
  if (patch.caption !== undefined) parts.push(`标题→「${patch.caption.trim()}」`);
  if (patch.dataType !== undefined) parts.push(`类型→${patch.dataType}`);
  if (patch.editor !== undefined) parts.push(`控件→${patch.editor}`);
  if (patch.scale !== undefined) parts.push(`小数位→${patch.scale}`);
  if (patch.size !== undefined) parts.push(`长度→${patch.size}`);
  if (patch.defaultData !== undefined) parts.push("默认值");
  if (patch.formula !== undefined || patch.definition !== undefined) parts.push("计算公式");
  if (patch.buttonLink !== undefined) parts.push("按钮关联");
  if (patch.comboItems !== undefined) parts.push("下拉选项");
  if (patch.view !== undefined) parts.push("列表视图");
  if (patch.translations) parts.push("多语种译文");
  return formatPatchSuffix(parts);
}

function applyStructureAction(
  ctx: ActionExecCtx,
  action: Extract<
    AgentAction,
    {
      type:
        | "add_catalog"
        | "delete_catalog"
        | "add_module"
        | "update_module"
        | "delete_module"
        | "add_group"
        | "update_group"
        | "delete_group"
        | "add_dictionary"
        | "update_dictionary"
        | "delete_dictionary"
        | "add_dictionary_field"
        | "update_dictionary_field"
        | "delete_dictionary_field";
    }
  >
): { summary: string } {
  const {
    next,
    actionIndex,
    langCodes,
    lineage,
    touchedPaths,
    touchedModules,
    touchedFormulaPaths
  } = ctx;

  switch (action.type) {
    case "add_catalog": {
      let catalog: CatalogInfoDto;
      if ("manifest" in action) {
        if ("catalogName" in action) {
          throw new PreflightBlockError(makeBlock(
            actionIndex, action, "INVALID_CONTRACT", "", "同一个新增文件夹动作不能同时提供名称和清单",
            "创建空文件夹时只提供 catalogName，导入建模清单时只提供 manifest"
          ));
        }
        catalog = buildManifestCatalog(action.manifest, next);
      } else {
        catalog = CatalogInfoDto.create();
        const rawName = action.catalogName;
        if (rawName === undefined) {
          AccountHelper.handleSameFields("add", next.catalogs, catalog, ["name", "caption"]);
        } else {
          const name = typeof rawName === "string" ? rawName.trim() : "";
          if (!name || name.length > 200) {
            throw new PreflightBlockError(makeBlock(actionIndex, action, "INVALID_CONTRACT", "", "文件夹名称须为 1～200 个字符", "请提供有效文件夹名称"));
          }
          if (next.catalogs.some(item => item.name.trim() === name)) {
            throw new PreflightBlockError(makeBlock(actionIndex, action, "DUPLICATE_NAME_OR_TABLE", name, `同名文件夹「${name}」已存在`, "请指定其他文件夹名称"));
          }
          catalog.name = catalog.caption = name;
        }
      }
      AccountHelper.handleDefectField(catalog, CatalogInfoDto.create());
      syncNodeLanguages(catalog, langCodes);
      for (const mod of catalog.modules) {
        syncModuleLanguages(mod, langCodes);
        touchedModules.add(mod.name);
      }
      next.catalogs.push(catalog);
      return { summary: `新增业务空间下的文件夹「${catalog.name}」` };
    }

    case "delete_catalog": {
      const name = typeof action.catalogName === "string" ? action.catalogName.trim() : "";
      if (!name) {
        throw new PreflightBlockError(makeBlock(actionIndex, action, "INVALID_CONTRACT", "", "删除业务空间需要指定名称", "请提供账套中的完整业务空间名称"));
      }
      const matches = next.catalogs.filter(catalog => catalog.name === name);
      if (matches.length !== 1) {
        const code = matches.length ? "AMBIGUOUS_TARGET" : "TARGET_NOT_FOUND";
        const reason = matches.length ? `存在多个同名业务空间「${name}」` : `未找到业务空间「${name}」`;
        throw new PreflightBlockError(makeBlock(actionIndex, action, code, name, reason, "请确认唯一的业务空间名称"));
      }
      const catalog = matches[0];
      const modules = new Set((catalog.modules || []).map(module => module.name));
      const otherModules = next.catalogs.filter(item => item !== catalog).flatMap(item => item.modules || []);
      if (otherModules.some(module => modules.has(module.name))) {
        throw new PreflightBlockError(makeBlock(actionIndex, action, "AMBIGUOUS_TARGET", name, `「${name}」包含与其他业务空间同名的模块`, "请先核对并区分同名模块，再删除业务空间"));
      }
      const inbound = lineage.edges.filter(edge => modules.has(edge.targetModule) && !modules.has(edge.ownerModule));
      if (inbound.length) {
        const dependents = [...new Set(inbound.map(edge => edge.ownerModule))];
        throw new PreflightBlockError(makeBlock(
          actionIndex, action, "STRONG_DEPENDENCY_DELETE", name,
          `「${name}」中的模块仍被 ${dependents.join("、")} 引用（${inbound[0].detail}）`,
          "请先清理或迁移空间外的引用，再删除业务空间", dependents
        ));
      }
      next.catalogs.splice(next.catalogs.indexOf(catalog), 1);
      for (const moduleName of modules) {
        touchedModules.add(moduleName);
        touchedPaths.add(moduleName);
      }
      return { summary: `已删除业务空间「${catalog.name}」及其 ${(catalog.modules || []).length} 个模块` };
    }

    case "add_module": {
      const modName = action.module.name.trim();
      const tableName = action.module.table.trim();
      if (!modName || !IDENTIFIER_RE.test(tableName)) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "INVALID_CONTRACT",
            modName || "(未命名模块)",
            `模块名称或数据库表名「${tableName}」不合法`,
            "请提供有效模块名称与英文物理表名"
          )
        );
      }
      if (findModuleLocation(next, modName)) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "DUPLICATE_NAME_OR_TABLE",
            modName,
            `模块「${modName}」已存在`,
            "请更换模块名称，或改用更新模块指令"
          )
        );
      }
      const usedTables = collectUsedTableNames(next);
      if (usedTables.has(tableName.toLowerCase())) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "DUPLICATE_NAME_OR_TABLE",
            modName,
            `数据库表名「${tableName}」已存在`,
            "请更换全局唯一的物理表名"
          )
        );
      }
      usedTables.add(tableName.toLowerCase());

      let catalog = (next.catalogs || []).find(
        c => c.name === action.catalogName
      );
      if (!catalog) {
        if (!action.createCatalogIfMissing) {
          throw new PreflightBlockError(
            makeBlock(
              actionIndex,
              action,
              "TARGET_NOT_FOUND",
              action.catalogName,
              `未找到业务空间「${action.catalogName}」`,
              "请先创建目标业务空间，或指定已有业务空间"
            )
          );
        }
        catalog = CatalogInfoDto.create();
        catalog.name = catalog.caption = action.catalogName.trim();
        syncNodeLanguages(catalog, langCodes);
        next.catalogs.push(catalog);
      }

      const mod = ModuleInfoDto.create();
      mod.name = modName;
      mod.caption = (action.module.caption ?? modName).trim();
      mod.table_name = tableName;
      mod.table_view_name = `V_${tableName}`;
      mod.tag_table_name = `${tableName}_Tag`;
      mod.user_define = action.module.userDefine ?? true;
      mod.encryption = action.module.encryption ?? "etGeneral";
      mod.advance_search = action.module.advanceSearch ?? false;
      mod.title_field = action.module.titleField ?? "";
      syncNodeLanguages(mod, langCodes, undefined, action.module.translations);

      const subIdxRef = { value: 1 };
      for (const grpSpec of action.module.groups || []) {
        mod.groups.push(
          buildGroupFromSpec(
            mod,
            grpSpec,
            actionIndex,
            action,
            usedTables,
            langCodes,
            subIdxRef,
            touchedPaths,
            touchedFormulaPaths
          )
        );
      }

      catalog.modules.push(mod);
      touchedModules.add(modName);
      touchedPaths.add(modName);
      return { summary: `在「${catalog.name}」新增模块「${modName}」` };
    }

    case "update_module": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      const mod = loc.module;
      const p = action.patch;
      if (p.caption !== undefined) mod.caption = p.caption.trim();
      if (p.disabled !== undefined) mod.disabled = p.disabled;
      if (p.titleField !== undefined) mod.title_field = p.titleField;
      if (p.advanceSearch !== undefined) mod.advance_search = p.advanceSearch;
      if (p.userDefine !== undefined) mod.user_define = p.userDefine;
      if (p.viewSql !== undefined) mod.view_sql = p.viewSql;
      if (p.encryption !== undefined) mod.encryption = p.encryption;
      assignDefined(mod.behavior, p.behavior, BehaviorPropertiesDto.create());
      if (p.snapshotClassName !== undefined) {
        mod.advanced.snapshot_class_name = p.snapshotClassName;
      }
      if (p.snapshot !== undefined) {
        const defaults = ImageInfoDto.create();
        const snapshot = mod.advanced.snapshot || ImageInfoDto.create();
        assignDefined(snapshot, p.snapshot, defaults, { nullable: Object.keys(defaults) });
        mod.advanced.snapshot = snapshot;
      }
      if (p.thumbnailsClassName !== undefined) {
        mod.advanced.thumbnails_class_name = p.thumbnailsClassName;
      }
      if (p.thumbnails !== undefined) {
        const defaults = ImageTextInfoDto.create();
        const thumbnails = mod.advanced.thumbnails || ImageTextInfoDto.create();
        assignDefined(thumbnails, p.thumbnails, defaults, { nullable: Object.keys(defaults) });
        mod.advanced.thumbnails = thumbnails;
      }
      if (p.translations) {
        syncNodeLanguages(mod, langCodes, undefined, p.translations);
      }
      touchedModules.add(mod.name);
      touchedPaths.add(mod.name);
      return { summary: `已更新模块「${mod.name}」${summarizeContainerPatch(p) || "配置"}` };
    }

    case "delete_module": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      if (!action.force) {
        const inbound = lineage.edges.filter(
          e =>
            e.ownerModule !== action.moduleName &&
            e.targetModule === action.moduleName
        );
        if (inbound.length) {
          const impacted = [...new Set(inbound.map(e => e.ownerModule))];
          throw new PreflightBlockError(
            makeBlock(
              actionIndex,
              action,
              "STRONG_DEPENDENCY_DELETE",
              action.moduleName,
              `删除拦截：模块「${action.moduleName}」正被 ${impacted.join("、")} 引用（${inbound[0].detail}）`,
              "请先清理或迁移下游模块的引用规则后再删除",
              impacted
            )
          );
        }
      }
      loc.catalog.modules.splice(loc.moduleIndex, 1);
      touchedModules.add(action.moduleName);
      touchedPaths.add(action.moduleName);
      return { summary: `已删除模块「${action.moduleName}」` };
    }

    case "add_group": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      const mod = loc.module;
      const gPath = `${mod.name}.${action.group.name.trim()}`;
      const subIdxRef = {
        value: mod.groups.filter(g => g.is_table).length + 1
      };
      const grp = buildGroupFromSpec(
        mod,
        action.group,
        actionIndex,
        action,
        collectUsedTableNames(next),
        langCodes,
        subIdxRef,
        touchedPaths,
        touchedFormulaPaths
      );
      mod.groups.push(grp);
      touchedModules.add(mod.name);
      touchedPaths.add(gPath);
      return { summary: `已在「${mod.name}」新增字段集「${grp.name}」` };
    }

    case "update_group": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      const grp = loc.module.groups.find(g => g.name === action.groupName);
      if (!grp) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "TARGET_NOT_FOUND",
            `${action.moduleName}.${action.groupName}`,
            `未找到字段集「${action.moduleName}.${action.groupName}」`,
            "请确认模块与字段集名称"
          )
        );
      }
      const p = action.patch;
      if (p.caption !== undefined) grp.caption = p.caption.trim();
      if (p.disabled !== undefined) grp.disabled = p.disabled;
      const editDefaults = GroupEditPropertiesDto.create();
      const searchDefaults = GroupSearchPropertiesDto.create();
      const viewDefaults = GroupViewPropertiesDto.create();
      assignDefined(grp.edit, p.editPatch, editDefaults);
      assignDefined(grp.search, p.searchPatch, searchDefaults);
      assignDefined(grp.view, p.viewPatch, viewDefaults);
      assignDefined(grp.edit, {
        columns: p.columns,
        preview_columns: p.previewColumns,
        group_index: p.groupIndex,
        label_spacing: p.labelSpacing,
        read_only: p.readOnly,
        visible: p.visible,
        enabled: p.enabled,
        expanded: p.expanded,
        mode: p.mode,
        label_position: p.labelPosition
      }, editDefaults);
      assignDefined(grp.search, {
        searchable: p.searchable,
        show_in_parent: p.showInParent
      }, searchDefaults);
      assignDefined(grp.view, { auto_width: p.autoWidth, height: p.height }, viewDefaults);
      if (p.translations) {
        syncNodeLanguages(grp, langCodes, undefined, p.translations);
      }
      touchedModules.add(action.moduleName);
      touchedPaths.add(`${action.moduleName}.${action.groupName}`);
      return {
        summary: `已更新字段集「${action.moduleName}.${action.groupName}」${summarizeContainerPatch(p)}`
      };
    }

    case "delete_group": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      const gIdx = loc.module.groups.findIndex(g => g.name === action.groupName);
      if (gIdx < 0) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "TARGET_NOT_FOUND",
            `${action.moduleName}.${action.groupName}`,
            `未找到字段集「${action.moduleName}.${action.groupName}」`,
            "请确认目标字段集是否存在"
          )
        );
      }
      const grp = loc.module.groups[gIdx];
      if (!action.force) {
        for (const f of grp.fields || []) {
          const full = grp.is_table
            ? `${action.moduleName}.${grp.name}.${f.name}`
            : `${action.moduleName}.${f.name}`;
          const refs = collectRuleReferencesToTarget(
            lineage,
            full,
            !grp.is_table ? `${action.moduleName}.${grp.name}.${f.name}` : undefined
          ).filter(
            e =>
              !grp.fields.some(gf => {
                const gfPath = grp.is_table
                  ? `${action.moduleName}.${grp.name}.${gf.name}`
                  : `${action.moduleName}.${gf.name}`;
                return gfPath === e.ownerLabel;
              })
          );
          if (refs.length) {
            const impacted = [...new Set(refs.map(r => r.ownerModule))];
            throw new PreflightBlockError(
              makeBlock(
                actionIndex,
                action,
                "STRONG_DEPENDENCY_DELETE",
                `${action.moduleName}.${grp.name}`,
                `删除拦截：字段集内「${f.name}」仍被 ${refs[0].ownerModule}（${refs[0].detail}）引用`,
                "请先清理关联引用后再删除字段集",
                impacted
              )
            );
          }
        }
      }
      loc.module.groups.splice(gIdx, 1);
      touchedModules.add(action.moduleName);
      touchedPaths.add(`${action.moduleName}.${action.groupName}`);
      return {
        summary: `已删除字段集「${action.moduleName}.${action.groupName}」`
      };
    }

    case "add_dictionary": {
      const dName = action.dictionary.name.trim();
      const table = action.dictionary.table.trim();
      if (!dName || !IDENTIFIER_RE.test(table)) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "INVALID_CONTRACT",
            dName || "(未命名字典)",
            `业务字典名称或表名「${table}」不合法`,
            "请提供有效字典名称与英文表名（如 Dic_Currency）"
          )
        );
      }
      if ((next.dictionaries || []).some(d => d.name === dName)) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "DUPLICATE_NAME_OR_TABLE",
            dName,
            `业务字典「${dName}」已存在`,
            "请更换字典名称"
          )
        );
      }
      if (collectUsedTableNames(next).has(table.toLowerCase())) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "DUPLICATE_NAME_OR_TABLE",
            dName,
            `字典数据库表名「${table}」已存在`,
            "请更换唯一物理表名"
          )
        );
      }
      const dict = DictionariesInfoDto.create();
      dict.name = dName;
      dict.caption = (action.dictionary.caption ?? dName).trim();
      dict.table_name = table;
      syncNodeLanguages(dict, langCodes, undefined, action.dictionary.translations);

      const seenNames = new Set<string>();
      const seenCols = new Set<string>();
      for (const fSpec of action.dictionary.fields || []) {
        const fPath = `${dName}.${fSpec.name}`;
        const block = validateNewFieldSpec(
          actionIndex,
          action,
          fPath,
          null,
          null,
          fSpec,
          true
        );
        if (block) throw new PreflightBlockError(block);
        if (
          seenNames.has(fSpec.name.trim()) ||
          seenCols.has(fSpec.column.trim().toLowerCase())
        ) {
          throw new PreflightBlockError(
            makeBlock(
              actionIndex,
              action,
              "DUPLICATE_NAME_OR_TABLE",
              fPath,
              `字典内存在重复字段「${fSpec.name}」或编码「${fSpec.column}」`,
              "请确保字典字段名称与编码唯一"
            )
          );
        }
        seenNames.add(fSpec.name.trim());
        seenCols.add(fSpec.column.trim().toLowerCase());
        dict.fields.push(hydrateNewField(fSpec, null, langCodes));
      }
      next.dictionaries.push(dict);
      touchedPaths.add(dName);
      return { summary: `新增业务字典「${dName}」` };
    }

    case "add_dictionary_field": {
      const dict = (next.dictionaries || []).find(
        d => d.name === action.dictionaryName
      );
      if (!dict) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "TARGET_NOT_FOUND",
            action.dictionaryName,
            `未找到业务字典「${action.dictionaryName}」`,
            "请先创建该业务字典或确认字典名称"
          )
        );
      }
      const fPath = `${dict.name}.${action.field.name}`;
      const block = validateNewFieldSpec(
        actionIndex,
        action,
        fPath,
        null,
        null,
        action.field,
        true
      );
      if (block) throw new PreflightBlockError(block);
      if (
        dict.fields.some(
          f =>
            f.name === action.field.name.trim() ||
            f.data.field_name.toLowerCase() ===
              action.field.column.trim().toLowerCase()
        )
      ) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "DUPLICATE_NAME_OR_TABLE",
            fPath,
            `字典「${dict.name}」中字段或编码已存在`,
            "请更换字段名称与编码"
          )
        );
      }
      dict.fields.push(hydrateNewField(action.field, null, langCodes));
      touchedPaths.add(fPath);
      return { summary: `已在字典「${dict.name}」新增字段「${action.field.name}」` };
    }

    case "update_dictionary": {
      const dict = (next.dictionaries || []).find(
        d => d.name === action.dictionaryName
      );
      if (!dict) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "TARGET_NOT_FOUND",
            action.dictionaryName,
            `未找到业务字典「${action.dictionaryName}」`,
            "请确认字典名称"
          )
        );
      }
      const p = action.patch;
      if (p.caption !== undefined) dict.caption = p.caption.trim();
      if (p.disabled !== undefined) dict.disabled = p.disabled;
      assignDefined(dict.edit, p.editPatch, GroupEditPropertiesDto.create());
      if (p.translations) {
        syncNodeLanguages(dict, langCodes, undefined, p.translations);
      }
      touchedPaths.add(dict.name);
      return { summary: `已更新业务字典「${dict.name}」${summarizeContainerPatch(p)}` };
    }

    case "delete_dictionary": {
      const idx = (next.dictionaries || []).findIndex(
        d => d.name === action.dictionaryName
      );
      if (idx < 0) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "TARGET_NOT_FOUND",
            action.dictionaryName,
            `未找到业务字典「${action.dictionaryName}」`,
            "请确认字典名称"
          )
        );
      }
      const dict = next.dictionaries[idx];
      if (!action.force) {
        const refs = lineage.edges.filter(
          e =>
            e.targetPath === dict.name ||
            e.targetPath.startsWith(`${dict.name}.`)
        );
        if (refs.length) {
          const impacted = [...new Set(refs.map(r => r.ownerModule))];
          throw new PreflightBlockError(
            makeBlock(
              actionIndex,
              action,
              "STRONG_DEPENDENCY_DELETE",
              dict.name,
              `业务字典「${dict.name}」正被模块（${impacted.join("、")}）引用，禁止直接删除`,
              "建议改为禁用（disabled: true）或先解绑引用字段后再删除",
              impacted
            )
          );
        }
      }
      next.dictionaries.splice(idx, 1);
      touchedPaths.add(dict.name);
      return { summary: `已删除业务字典「${dict.name}」` };
    }

    case "update_dictionary_field": {
      const dict = (next.dictionaries || []).find(
        d => d.name === action.dictionaryName
      );
      const field = dict?.fields.find(f => f.name === action.fieldName);
      if (!dict || !field) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "TARGET_NOT_FOUND",
            `${action.dictionaryName}.${action.fieldName}`,
            `未找到字典字段「${action.dictionaryName}.${action.fieldName}」`,
            "请确认字典与字段名称"
          )
        );
      }
      const fPath = `${dict.name}.${field.name}`;
      patchFieldEntity(
        field,
        null,
        fPath,
        action.patch,
        actionIndex,
        action,
        langCodes,
        action.force
      );
      touchedPaths.add(fPath);
      return { summary: `已更新字典字段「${fPath}」${summarizeFieldPatch(action.patch)}` };
    }

    case "delete_dictionary_field": {
      const dict = (next.dictionaries || []).find(
        d => d.name === action.dictionaryName
      );
      const fIdx = dict?.fields.findIndex(f => f.name === action.fieldName) ?? -1;
      if (!dict || fIdx < 0) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "TARGET_NOT_FOUND",
            `${action.dictionaryName}.${action.fieldName}`,
            `未找到字典字段「${action.dictionaryName}.${action.fieldName}」`,
            "请确认字典与字段名称"
          )
        );
      }
      const fPath = `${dict.name}.${action.fieldName}`;
      if (!action.force) {
        const refs = lineage.edges.filter(e => e.targetPath === fPath);
        if (refs.length) {
          const impacted = [...new Set(refs.map(r => r.ownerModule))];
          throw new PreflightBlockError(
            makeBlock(
              actionIndex,
              action,
              "STRONG_DEPENDENCY_DELETE",
              fPath,
              `字典字段「${fPath}」正被模块（${impacted.join("、")}）引用，禁止直接删除`,
              "建议改为禁用（disabled: true）或先解绑引用后再删除",
              impacted
            )
          );
        }
      }
      dict.fields.splice(fIdx, 1);
      touchedPaths.add(fPath);
      return { summary: `已删除字典字段「${fPath}」` };
    }
  }
}

function applyMetaAction(
  ctx: ActionExecCtx,
  action: Extract<
    AgentAction,
    { type: "upsert_languages" | "trim_whitespace" | "rename_object" }
  >
): { summary: string; languagesTouched?: boolean } {
  const { next, actionIndex, langCodes, touchedPaths, touchedModules } = ctx;

  if (action.type === "upsert_languages") {
    const codes = populateAccountLanguages(
      next,
      action.codes,
      action.translations
    );
    return {
      summary: `已同步账套语种（共 ${codes.length} 种）`,
      languagesTouched: true
    };
  }

  if (action.type === "trim_whitespace") {
    const trimRenames: PendingRename[] = [];
    const fixed = trimVerifyWhitespace(next, action.targets, trimRenames);
    for (const r of trimRenames) {
      applyCascadeRename(next, r);
    }
    return {
      summary: fixed > 0 ? `已清理 ${fixed} 处首尾空字符` : ""
    };
  }

  // rename_object
  const nextName = action.newName.trim();
  if (!nextName) {
    throw new PreflightBlockError(
      makeBlock(
        actionIndex,
        action,
        "INVALID_CONTRACT",
        action.oldPath,
        "新名称不能为空",
        "请提供有效的新名称"
      )
    );
  }

  if (action.scope === "dictionary") {
    const dict = (next.dictionaries || []).find(d => d.name === action.oldPath);
    if (!dict) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "TARGET_NOT_FOUND",
          action.oldPath,
          `未找到字典「${action.oldPath}」`,
          "请确认字典名称"
        )
      );
    }
    if (
      nextName !== dict.name &&
      next.dictionaries.some(d => d.name === nextName)
    ) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "DUPLICATE_NAME_OR_TABLE",
          nextName,
          `字典「${nextName}」已存在`,
          "请使用不重复的字典名称"
        )
      );
    }
    dict.name = dict.caption = nextName;
    syncNodeLanguages(dict, langCodes, undefined, { $00000804: nextName });
    applyCascadeRename(next, {
      scope: "dictionary",
      oldPath: action.oldPath,
      newName: nextName
    });
    touchedPaths.add(action.oldPath);
    return { summary: `字典「${action.oldPath}」重命名为「${nextName}」` };
  }

  if (action.scope === "module") {
    const loc = requireModuleLocation(next, action.oldPath, actionIndex, action);
    if (nextName !== loc.module.name && findModuleLocation(next, nextName)) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "DUPLICATE_NAME_OR_TABLE",
          nextName,
          `模块「${nextName}」已存在`,
          "请更换不重复的模块名称"
        )
      );
    }
    loc.module.name = loc.module.caption = nextName;
    syncNodeLanguages(loc.module, langCodes, undefined, { $00000804: nextName });
    applyCascadeRename(next, {
      scope: "module",
      oldPath: action.oldPath,
      newName: nextName
    });
    touchedModules.add(nextName);
    touchedPaths.add(action.oldPath);
    return { summary: `模块「${action.oldPath}」重命名为「${nextName}」` };
  }

  if (action.scope === "field") {
    const parts = action.oldPath.split(".");
    if (parts.length < 2) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "INVALID_CONTRACT",
          action.oldPath,
          `无效字段路径：${action.oldPath}`,
          "请传入「模块名.字段名」或「模块名.字段集名.字段名」"
        )
      );
    }
    const loc = requireModuleLocation(next, parts[0], actionIndex, action);
    const resolved = requireModuleField(
      loc.module,
      parts[0],
      parts.slice(1).join("."),
      undefined,
      actionIndex,
      action
    );
    const reserved = resolved.group.is_table
      ? GROUP_SYSTEM_FIELD_SET
      : MODULE_SYSTEM_FIELD_SET;
    if (reserved.has(nextName)) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "SYSTEM_FIELD_CONFLICT",
          action.oldPath,
          `「${nextName}」命中系统保留字段，禁止重命名为该名称`,
          "请更换其他业务字段名称"
        )
      );
    }
    if (
      nextName !== resolved.field.name &&
      hasFieldNameConflict(
        loc.module,
        resolved.group,
        nextName,
        resolved.field.rid
      )
    ) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "DUPLICATE_NAME_OR_TABLE",
          action.oldPath,
          `目标位置已存在同名字段「${nextName}」`,
          "请使用不重复的字段名称"
        )
      );
    }
    const oldFullPath = resolved.group.is_table
      ? `${parts[0]}.${resolved.group.name}.${resolved.field.name}`
      : `${parts[0]}.${resolved.field.name}`;
    resolved.field.name = resolved.field.caption = nextName;
    syncNodeLanguages(resolved.field, langCodes, undefined, {
      $00000804: nextName
    });
    applyCascadeRename(next, {
      scope: "field",
      oldPath: oldFullPath,
      newName: nextName,
      moduleName: parts[0],
      groupIsTable: resolved.group.is_table,
      groupName: resolved.group.name
    });
    touchedModules.add(parts[0]);
    touchedPaths.add(oldFullPath);
    return { summary: `字段「${action.oldPath}」重命名为「${nextName}」` };
  }

  if (action.scope === "group") {
    const parts = action.oldPath.split(".");
    const loc = requireModuleLocation(next, parts[0], actionIndex, action);
    const grp = loc.module.groups.find(g => g.name === parts[1]);
    if (!grp) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "TARGET_NOT_FOUND",
          action.oldPath,
          `未找到字段集「${action.oldPath}」`,
          "请确认「模块名.字段集名」"
        )
      );
    }
    if (
      nextName !== grp.name &&
      loc.module.groups.some(g => g.name === nextName)
    ) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "DUPLICATE_NAME_OR_TABLE",
          action.oldPath,
          `模块内已存在字段集「${nextName}」`,
          "请使用不重复的字段集名称"
        )
      );
    }
    grp.name = grp.caption = nextName;
    syncNodeLanguages(grp, langCodes, undefined, { $00000804: nextName });
    applyCascadeRename(next, {
      scope: "group",
      oldPath: action.oldPath,
      newName: nextName,
      moduleName: parts[0]
    });
    touchedModules.add(parts[0]);
    touchedPaths.add(action.oldPath);
    return { summary: `字段集「${action.oldPath}」重命名为「${nextName}」` };
  }

  const parts = action.oldPath.split(".");
  const loc = requireModuleLocation(next, parts[0], actionIndex, action);
  const oldRuleName = parts.slice(1).join(".");
  const list =
    action.scope === "fill"
      ? loc.module.Fills
      : action.scope === "link"
        ? loc.module.Links
        : loc.module.Queries;
  const rule = oldRuleName ? list?.find(item => item.name === oldRuleName) : undefined;
  if (!rule) {
    throw new PreflightBlockError(
      makeBlock(
        actionIndex,
        action,
        "TARGET_NOT_FOUND",
        action.oldPath,
        `未找到规则「${action.oldPath}」`,
        "请传入「模块名.规则名」"
      )
    );
  }
  if (nextName !== rule.name && list.some(item => item.name === nextName)) {
    throw new PreflightBlockError(
      makeBlock(
        actionIndex,
        action,
        "DUPLICATE_NAME_OR_TABLE",
        action.oldPath,
        `模块内已存在同名规则「${nextName}」`,
        "请使用不重复的规则名称"
      )
    );
  }
  if (rule.button.caption === rule.name) rule.button.caption = nextName;
  rule.name = nextName;
  syncNodeLanguages(rule.button, langCodes, undefined, {
    $00000804: rule.button.caption
  });
  applyCascadeRename(next, {
    scope: action.scope,
    oldPath: action.oldPath,
    newName: nextName,
    moduleName: parts[0],
    ruleRid: rule.rid
  });
  touchedModules.add(parts[0]);
  touchedPaths.add(action.oldPath);
  return { summary: `规则「${action.oldPath}」重命名为「${nextName}」` };
}

function applyFieldAction(
  ctx: ActionExecCtx,
  action: Extract<
    AgentAction,
    { type: "add_field" | "update_field" | "delete_field" }
  >
): { summary: string } {
  const {
    next,
    actionIndex,
    langCodes,
    lineage,
    touchedPaths,
    touchedModules,
    touchedFormulaPaths
  } = ctx;
  const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);

  if (action.type === "add_field") {
    const targetGroup = loc.module.groups.find(g =>
      action.groupName ? g.name === action.groupName : !g.is_table
    );
    if (!targetGroup) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "TARGET_NOT_FOUND",
          `${action.moduleName}.${action.groupName || ""}`,
          `模块「${action.moduleName}」中未找到目标字段集`,
          "请指定已有的字段集，或先新增字段集"
        )
      );
    }
    const fPath = targetGroup.is_table
      ? `${action.moduleName}.${targetGroup.name}.${action.field.name}`
      : `${action.moduleName}.${action.field.name}`;
    const block = validateNewFieldSpec(
      actionIndex,
      action,
      fPath,
      loc.module,
      targetGroup,
      action.field
    );
    if (block) throw new PreflightBlockError(block);

    const field = hydrateNewField(action.field, loc.module, langCodes);
    targetGroup.fields.push(field);
    touchedModules.add(action.moduleName);
    touchedPaths.add(fPath);
    if (
      isFieldComputedOrVirtual(field.data.type, field.data.formula_class_name)
    ) {
      touchedFormulaPaths.add(fPath);
    }
    return {
      summary: `已在「${action.moduleName}.${targetGroup.name}」新增字段「${field.name}」`
    };
  }

  const resolved = requireModuleField(
    loc.module,
    action.moduleName,
    action.fieldName,
    action.groupName,
    actionIndex,
    action
  );
  const f = resolved.field;
  const fPath = resolved.group.is_table
    ? `${action.moduleName}.${resolved.group.name}.${f.name}`
    : `${action.moduleName}.${f.name}`;

  if (action.type === "delete_field") {
    if (!action.force) {
      const shortOrLong = !resolved.group.is_table
        ? `${action.moduleName}.${resolved.group.name}.${f.name}`
        : undefined;
      const refs = collectRuleReferencesToTarget(lineage, fPath, shortOrLong);
      if (refs.length) {
        const impacted = [...new Set(refs.map(r => r.ownerModule))];
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "STRONG_DEPENDENCY_DELETE",
            fPath,
            `删除拦截：「${fPath}」仍被 ${refs[0].ownerModule}（${refs[0].detail}）引用`,
            "建议改为隐藏（visible: false）或先清理下游引用规则后再删除",
            impacted
          )
        );
      }
    }
    resolved.group.fields.splice(resolved.fieldIndex, 1);
    touchedModules.add(action.moduleName);
    touchedPaths.add(fPath);
    return { summary: `已删除字段「${action.moduleName}.${action.fieldName}」` };
  }

  // update_field
  const p = action.patch;
  patchFieldEntity(
    f,
    loc.module,
    fPath,
    p,
    actionIndex,
    action,
    langCodes,
    action.force
  );

  touchedModules.add(action.moduleName);
  touchedPaths.add(fPath);
  if (
    p.formula !== undefined ||
    p.definition !== undefined ||
    isFieldComputedOrVirtual(f.data.type, f.data.formula_class_name)
  ) {
    touchedFormulaPaths.add(fPath);
  }
  return {
    summary: `已更新字段「${action.moduleName}.${action.fieldName}」${summarizeFieldPatch(p) || "属性"}`
  };
}

function patchFieldEntity(
  f: ReturnType<typeof hydrateNewField>,
  mod: ModuleInfoDto | null,
  fPath: string,
  p: FieldUpdatePatch,
  actionIndex: number,
  action: AgentAction,
  langCodes: string[],
  force?: boolean
) {
  if (p.dataType !== undefined && p.dataType !== f.data.data_type) {
    if (!force && !isDataTypeConversionCompatible(f.data.data_type, p.dataType)) {
      throw new PreflightBlockError(
        makeBlock(
          actionIndex,
          action,
          "INCOMPATIBLE_TYPE_CONVERSION",
          fPath,
          `字段「${fPath}」不能从「${f.data.data_type}」直接强转为「${p.dataType}」，可能破坏已有数据与公式引用`,
          "建议新建目标类型字段并做数据迁移，或保留原类型"
        )
      );
    }
  }

  const nextDataType = p.dataType === undefined ? f.data.data_type : p.dataType;
  const currentEditor = p.dataType !== undefined &&
    !VALID_EDITORS_BY_TYPE[nextDataType]?.includes(f.edit.editor)
    ? fieldTypes[nextDataType]?.editor
    : f.edit.editor;
  const block = validateFieldConfiguration(actionIndex, action, fPath, f.data, p, currentEditor);
  if (block) throw new PreflightBlockError(block);

  if (p.caption !== undefined) f.caption = p.caption.trim();
  if (p.fieldType !== undefined) f.data.type = p.fieldType;
  if (p.dataType !== undefined) f.data.data_type = p.dataType;
  const editor = p.editPatch?.editor ?? p.editor ?? currentEditor;
  if (editor && (editor !== f.edit.editor || p.editor !== undefined || p.editPatch?.editor !== undefined)) {
    ensureEditorDefaults(f, editor);
  }

  applyFieldExtendedProps(f, p);
  applyFieldAttributes(f, {
    required: p.required,
    unique: p.unique,
    indexed: p.indexed,
    notZero: p.notZero
  });
  applyFieldFormulaAndControl(f, mod, {
    definition: p.definition,
    formula: p.formula,
    buttonLink: p.buttonLink,
    comboItems: p.comboItems,
    view: p.view
  });

  if (isFieldComputedOrVirtual(f.data.type, f.data.formula_class_name)) {
    f.edit.read_only = true;
  }

  if (p.translations) {
    syncNodeLanguages(f, langCodes, undefined, p.translations);
  }
}

function applyRuleAction(
  ctx: ActionExecCtx,
  action: Extract<
    AgentAction,
    {
      type:
        | "upsert_fill"
        | "delete_fill"
        | "upsert_link"
        | "delete_link"
        | "upsert_query"
        | "delete_query"
        | "upsert_condition_rule"
        | "delete_condition_rule";
    }
  >
): { summary: string } {
  const {
    next,
    actionIndex,
    langCodes,
    lineage,
    touchedPaths,
    touchedModules
  } = ctx;

  switch (action.type) {
    case "upsert_fill": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      const spec = action.fill;
      const fillName = spec.name.trim();
      let fill = loc.module.Fills.find(item => item.name === fillName);
      const isNew = !fill;
      if (!fill) {
        fill = FillInfoDto.create();
        fill.name = fillName;
        loc.module.Fills.push(fill);
      }
      fill.caption = (spec.caption ?? fillName).trim();
      if (spec.attributes) {
        fill.attributesList = [...spec.attributes];
        fill.attributes = `[${fill.attributesList.join(",")}]`;
      }
      fill.properties_class_name = spec.propertiesClassName;
      fill.properties.conditions =
        spec.propertiesClassName === "Expression" ? spec.conditions ?? "" : "";
      fill.properties.sql =
        spec.propertiesClassName === "SQLScript" ? spec.sql ?? "" : "";
      if (spec.params !== undefined) {
        fill.params = buildRuleParams(spec.params, langCodes);
      }
      if (spec.output !== undefined) {
        const prevOutputs = fill.properties.output || [];
        fill.properties.output = spec.output.map((item, idx) => {
          const prev =
            prevOutputs.find(
              p => p.dest_field === item.destField && p.source_field === item.sourceField
            ) ?? prevOutputs.find(p => p.dest_field === item.destField);
          const out = FillPropertiesOutputModelDto.create();
          out.index = idx;
          out.name = (
            item.name ??
            (prev?.name || item.destField.split(".").pop()) ??
            ""
          ).trim();
          out.source_field = item.sourceField;
          out.dest_field = item.destField;
          out.join_conditions =
            item.joinConditions !== undefined
              ? item.joinConditions
              : (prev?.join_conditions ?? null);
          out.sort_kind =
            item.sortKind !== undefined ? item.sortKind : (prev?.sort_kind ?? null);
          out.summary =
            item.summary !== undefined ? item.summary : (prev?.summary ?? null);
          out.data_type =
            item.dataType !== undefined ? item.dataType : (prev?.data_type ?? null);
          out.visible =
            item.visible !== undefined ? item.visible : (prev?.visible ?? true);
          out.searchable =
            item.searchable !== undefined
              ? item.searchable
              : (prev?.searchable ?? true);
          out.width = item.width !== undefined ? item.width : (prev?.width ?? 80);
          out.languages = prev?.languages ? { ...prev.languages } : {};
          syncNodeLanguages(
            { name: out.name, languages: out.languages },
            langCodes,
            undefined,
            item.translations
          );
          return out;
        });
      }
      applyRuleButton(
        fill.button,
        fillName,
        spec.caption,
        spec.buttonVisible,
        spec.buttonEmbedded,
        langCodes,
        spec.translations
      );
      touchedModules.add(action.moduleName);
      touchedPaths.add(`${action.moduleName}.${fillName}`);
      return {
        summary: `${isNew ? "新增" : "更新"}填充规则「${action.moduleName}.${fillName}」`
      };
    }

    case "delete_fill":
      return {
        summary: deleteModuleRule(
          next,
          actionIndex,
          action,
          lineage,
          action.moduleName,
          "fill",
          action.fillName,
          action.force,
          touchedModules,
          touchedPaths
        )
      };

    case "upsert_link": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      const spec = action.link;
      const linkName = spec.name.trim();
      let link = loc.module.Links.find(item => item.name === linkName);
      const isNew = !link;
      if (!link) {
        link = LinkInfoDto.create();
        link.name = linkName;
        loc.module.Links.push(link);
      }
      link.caption = (spec.caption ?? linkName).trim();
      link.properties_class_name = spec.propertiesClassName;
      link.properties.module = spec.targetModule;
      link.properties.field_name = spec.fieldName ?? "";
      link.properties.conditions =
        spec.propertiesClassName === "Expression" ? spec.conditions ?? "" : "";
      link.properties.sql =
        spec.propertiesClassName === "SQLScript" ? spec.sql ?? "" : "";
      applyRuleButton(
        link.button,
        linkName,
        spec.caption,
        spec.buttonVisible,
        spec.buttonEmbedded,
        langCodes,
        spec.translations
      );
      touchedModules.add(action.moduleName);
      touchedPaths.add(`${action.moduleName}.${linkName}`);
      return {
        summary: `${isNew ? "新增" : "更新"}跳转链接「${action.moduleName}.${linkName}」`
      };
    }

    case "delete_link":
      return {
        summary: deleteModuleRule(
          next,
          actionIndex,
          action,
          lineage,
          action.moduleName,
          "link",
          action.linkName,
          action.force,
          touchedModules,
          touchedPaths
        )
      };

    case "upsert_query": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      const spec = action.query;
      const queryName = spec.name.trim();
      let query = loc.module.Queries.find(item => item.name === queryName);
      const isNew = !query;
      if (!query) {
        query = QueryInfoDto.create();
        query.name = queryName;
        loc.module.Queries.push(query);
      }
      query.caption = (spec.caption ?? queryName).trim();
      query.properties_class_name = spec.propertiesClassName;
      query.properties.data_link.module = spec.targetModule;
      query.properties.data_link.field_name = spec.targetFieldName ?? "";
      query.properties.conditions =
        spec.propertiesClassName === "Expression" ? spec.conditions ?? "" : "";
      query.properties.sql =
        spec.propertiesClassName === "SQLScript" ? spec.sql ?? "" : "";
      if (spec.embedded !== undefined) {
        const defaults = EmbeddedDto.create();
        query.embedded ??= EmbeddedDto.create();
        assignDefined(query.embedded, spec.embedded, defaults);
      }
      if (spec.params !== undefined) {
        query.params = buildRuleParams(spec.params, langCodes);
      }
      if (spec.output !== undefined) {
        const prevOutputs = query.properties.output || [];
        query.properties.output = spec.output.map((item, idx) => {
          const prev =
            prevOutputs.find(p => p.field_name === item.fieldName && p.name === item.name) ??
            prevOutputs.find(p => p.field_name === item.fieldName || p.name === item.name);
          const out = QueryPropertiesOutputModelDto.create();
          out.index = idx;
          out.name = item.name.trim();
          out.field_name = item.fieldName;
          out.display_format =
            item.displayFormat !== undefined
              ? item.displayFormat
              : (prev?.display_format ?? "");
          out.footer_summary =
            item.footerSummary !== undefined
              ? item.footerSummary
              : (prev?.footer_summary ?? null);
          out.join_conditions =
            item.joinConditions !== undefined
              ? item.joinConditions
              : (prev?.join_conditions ?? null);
          out.sort_kind =
            item.sortKind !== undefined ? item.sortKind : (prev?.sort_kind ?? null);
          out.summary =
            item.summary !== undefined ? item.summary : (prev?.summary ?? null);
          out.visible =
            item.visible !== undefined ? item.visible : (prev?.visible ?? true);
          out.width = item.width !== undefined ? item.width : (prev?.width ?? 80);
          out.languages = prev?.languages ? { ...prev.languages } : {};
          syncNodeLanguages(
            { name: out.name, languages: out.languages },
            langCodes,
            undefined,
            item.translations
          );
          return out;
        });
      }
      applyRuleButton(
        query.button,
        queryName,
        spec.caption,
        spec.buttonVisible,
        spec.buttonEmbedded,
        langCodes,
        spec.translations
      );
      touchedModules.add(action.moduleName);
      touchedPaths.add(`${action.moduleName}.${queryName}`);
      return {
        summary: `${isNew ? "新增" : "更新"}关联查询「${action.moduleName}.${queryName}」`
      };
    }

    case "delete_query":
      return {
        summary: deleteModuleRule(
          next,
          actionIndex,
          action,
          lineage,
          action.moduleName,
          "query",
          action.queryName,
          action.force,
          touchedModules,
          touchedPaths
        )
      };

    case "upsert_condition_rule": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      const owner = action.groupName
        ? loc.module.groups.find(g => g.name === action.groupName)
        : loc.module;
      if (!owner) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "TARGET_NOT_FOUND",
            `${action.moduleName}.${action.groupName}`,
            `未找到字段集「${action.moduleName}.${action.groupName}」`,
            "请确认字段集名称"
          )
        );
      }
      if (!owner.advanced.conditions_config) {
        owner.advanced.conditions_config = ConditionsConfigDto.create();
      }
      if (!owner.advanced.conditions_config.config) {
        owner.advanced.conditions_config.config = ConditionalResponderDto.create();
      }
      const list = owner.advanced.conditions_config.config.ifElseList;
      const spec = action.rule;
      const ruleName = spec.name.trim();
      const ruleDto = IfElseConfigDto.create();
      ruleDto.name = ruleName;
      ruleDto.mode = spec.mode ?? null;
      ruleDto.trigger = [...spec.trigger];
      ruleDto.triggerFields = [...(spec.triggerFields || [])];
      ruleDto.ifList = spec.ifList.map((cond, idx) => {
        const dto = IfConditionsDto.create();
        dto.index = String(idx + 1);
        dto.mode = cond.mode ?? null;
        dto.dataField = cond.dataField;
        dto.logicalSymbol = cond.logicalSymbol;
        dto.dataValue = cond.dataValue;
        if (cond.dataType) (dto as any).dataType = cond.dataType;
        return dto;
      });
      const mapExe = (
        arr: ConditionRuleSpec["matchedList"]
      ): ExecuteConditionsDto[] =>
        arr.map(item => {
          const dto = ExecuteConditionsDto.create();
          dto.action = item.action;
          dto.controlData = item.controlData;
          dto.controlType = item.controlType;
          dto.controlDataProps = item.controlDataProps ?? null;
          dto.controlProps = item.controlProps ?? null;
          dto.changeData = item.changeData;
          dto.params = item.params ?? null;
          return dto;
        });
      ruleDto.matchedList = mapExe(spec.matchedList);
      ruleDto.unmatchedList = mapExe(spec.unmatchedList || []);

      const existingIdx = list.findIndex(r => r.name === ruleName);
      if (existingIdx >= 0) list[existingIdx] = ruleDto;
      else list.push(ruleDto);

      owner.advanced.conditions_config.condition_name =
        list.length === 1 ? list[0].name : `${list[0].name}等`;
      touchedModules.add(action.moduleName);
      touchedPaths.add(
        action.groupName
          ? `${action.moduleName}.${action.groupName}`
          : action.moduleName
      );
      return {
        summary: `${existingIdx >= 0 ? "更新" : "新增"}条件响应规则「${ruleName}」`
      };
    }

    case "delete_condition_rule": {
      const loc = requireModuleLocation(next, action.moduleName, actionIndex, action);
      const owner = action.groupName
        ? loc.module.groups.find(g => g.name === action.groupName)
        : loc.module;
      const list = owner?.advanced?.conditions_config?.config?.ifElseList;
      const idx = list?.findIndex(r => r.name === action.ruleName) ?? -1;
      if (!owner || !list || idx < 0) {
        throw new PreflightBlockError(
          makeBlock(
            actionIndex,
            action,
            "TARGET_NOT_FOUND",
            `${action.moduleName}.${action.ruleName}`,
            `未找到条件响应规则「${action.ruleName}」`,
            "请确认规则名称"
          )
        );
      }
      list.splice(idx, 1);
      owner.advanced.conditions_config!.condition_name =
        list.length === 0
          ? "None"
          : list.length === 1
            ? list[0].name
            : `${list[0].name}等`;
      touchedModules.add(action.moduleName);
      return { summary: `已删除条件响应规则「${action.ruleName}」` };
    }
  }
}

export function applySingleAction(
  next: AccountDto,
  action: AgentAction,
  actionIndex: number,
  touchedPaths: Set<string>,
  touchedModules: Set<string>,
  touchedFormulaPaths: Set<string>
): { summary: string; languagesTouched?: boolean } {
  const ctx: ActionExecCtx = {
    next,
    actionIndex,
    langCodes: normalizeLanguageCodes(next),
    lineage: buildAccountLineage(next),
    touchedPaths,
    touchedModules,
    touchedFormulaPaths
  };

  switch (action.type) {
    case "add_catalog":
    case "delete_catalog":
    case "add_module":
    case "update_module":
    case "delete_module":
    case "add_group":
    case "update_group":
    case "delete_group":
    case "add_dictionary":
    case "update_dictionary":
    case "delete_dictionary":
    case "add_dictionary_field":
    case "update_dictionary_field":
    case "delete_dictionary_field":
      return applyStructureAction(ctx, action);
    case "upsert_languages":
    case "trim_whitespace":
    case "rename_object":
      return applyMetaAction(ctx, action);
    case "add_field":
    case "update_field":
    case "delete_field":
      return applyFieldAction(ctx, action);
    case "upsert_fill":
    case "delete_fill":
    case "upsert_link":
    case "delete_link":
    case "upsert_query":
    case "delete_query":
    case "upsert_condition_rule":
    case "delete_condition_rule":
      return applyRuleAction(ctx, action);
  }
}
