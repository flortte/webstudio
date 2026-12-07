/* 定义并校验建模清单，将其转换为账套结构，同时提供账套标识和状态指纹。 */
import {
  AccountDto,
  CatalogInfoDto,
  ModuleInfoDto,
  GroupInfoDto,
  FieldInfoDto
} from "@/model/account-model";
import type { BasicDataType, DataEditType } from "@/model/properties-model";

export interface ManifestField {
  name: string;
  column: string;
  type: BasicDataType;
  required: boolean;
  scale?: number;
  multiply?: [string, string];
}

export interface AgentManifest {
  version: 1;
  title: string;
  requirement: string;
  catalog: {
    name: string;
    modules: {
      name: string;
      table: string;
      groups: { name: string; isTable: boolean; fields: ManifestField[] }[];
    }[];
  };
}

export const fieldTypes: Record<
  BasicDataType,
  { label: string; editor: DataEditType }
> = {
  dtString: { label: "文本", editor: "TextEdit" },
  dtInteger: { label: "整数", editor: "SpinEdit" },
  dtFloat: { label: "小数", editor: "CurrencyEdit" },
  dtBoolean: { label: "布尔", editor: "CheckBox" },
  dtDateTime: { label: "日期时间", editor: "DateEdit" },
  dtMemo: { label: "长文本", editor: "Memo" },
  dtImage: { label: "图片", editor: "Image" },
  dtBinary: { label: "二进制", editor: "TextEdit" },
  dtTimeStamp: { label: "时间戳", editor: "TextEdit" },
  dtUrl: { label: "网址", editor: "Url" }
};

function requireValue(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new Error(reason);
}

function text(value: unknown): value is string {
  return (
    typeof value === "string" && value.trim().length > 0 && value.length <= 200
  );
}

function identifier(value: unknown): value is string {
  return (
    typeof value === "string" && /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/.test(value)
  );
}

// shortcut: 本地清单支持新增结构和同组乘法公式；需要更多公式时再扩展契约及引用校验。
export function validateManifest(
  value: unknown
): asserts value is AgentManifest {
  const source = value as AgentManifest;
  requireValue(
    source && source.version === 1 && text(source.title),
    "清单版本或标题无效"
  );
  requireValue(
    typeof source.requirement === "string" &&
      source.requirement.length <= 50000,
    "需求说明无效"
  );
  requireValue(
    source.catalog && text(source.catalog.name),
    "业务空间名称不能为空"
  );
  const modules = source.catalog.modules;
  requireValue(
    Array.isArray(modules) && modules.length <= 30,
    "清单的 modules 须为数组，最多 30 个模块"
  );
  const tables = new Set<string>();
  const moduleNames = new Set<string>();
  for (const module of modules) {
    requireValue(
      module && text(module.name) && identifier(module.table),
      "模块名称或数据库表名无效"
    );
    requireValue(
      !tables.has(module.table.toLowerCase()) && !moduleNames.has(module.name),
      "模块名称或表名重复"
    );
    tables.add(module.table.toLowerCase());
    moduleNames.add(module.name);
    requireValue(
      Array.isArray(module.groups) && module.groups.length <= 30,
      "模块的 groups 须为数组，最多 30 个字段集"
    );
    const columns = new Set<string>();
    const fieldPaths = new Set<string>();
    const groupNames = new Set<string>();
    for (const group of module.groups) {
      requireValue(
        group && text(group.name) && typeof group.isTable === "boolean",
        "字段组名称或主子表类型无效"
      );
      requireValue(!groupNames.has(group.name), "字段组名称重复");
      groupNames.add(group.name);
      requireValue(
        Array.isArray(group.fields) && group.fields.length <= 100,
        "字段集的 fields 须为数组，最多 100 个字段"
      );
      for (const field of group.fields) {
        requireValue(
          field && text(field.name) && identifier(field.column),
          "字段名称或数据库字段名无效"
        );
        requireValue(
          Object.prototype.hasOwnProperty.call(fieldTypes, field.type) &&
            typeof field.required === "boolean",
          "字段类型或必填属性无效"
        );
        requireValue(
          !columns.has(field.column.toLowerCase()),
          "同一模块中数据库字段名重复"
        );
        columns.add(field.column.toLowerCase());
        const fieldPath = group.isTable
          ? `${group.name}.${field.name}`
          : field.name;
        requireValue(!fieldPaths.has(fieldPath), "同一模块中字段引用路径重复");
        fieldPaths.add(fieldPath);
        requireValue(
          field.scale === undefined ||
            (Number.isInteger(field.scale) &&
              field.scale >= 0 &&
              field.scale <= 10),
          "小数位数须为 0～10"
        );
        if (field.multiply !== undefined) {
          requireValue(
            field.type === "dtFloat" &&
              Array.isArray(field.multiply) &&
              field.multiply.length === 2,
            "金额公式须为两个数值字段相乘"
          );
          for (const column of field.multiply) {
            requireValue(
              column !== field.column &&
                group.fields.some(
                  item =>
                    item.column === column &&
                    ["dtFloat", "dtInteger"].includes(item.type) &&
                    !item.multiply
                ),
              "公式引用须为同组的普通数值字段"
            );
            const operand = group.fields.find(item => item.column === column)!;
            const path = group.isTable
              ? [module.name, group.name, operand.name]
              : [module.name, operand.name];
            requireValue(
              path.every(part => /^[\u4e00-\u9fa5A-Za-z0-9_￥$]+$/.test(part)),
              "公式引用名称含设计器不支持的字符"
            );
          }
        }
      }
    }
  }
}

export function buildManifestCatalog(
  manifest: AgentManifest,
  account: AccountDto
): CatalogInfoDto {
  validateManifest(manifest);
  requireValue(
    !account.catalogs.some(catalog => catalog.name === manifest.catalog.name),
    "同名业务空间已存在，请先撤销本次应用或修改清单名称"
  );
  const existingTables = new Set(
    account.catalogs
      .flatMap(catalog => catalog.modules)
      .flatMap(module => [
        module.table_name,
        ...module.groups
          .filter(group => group.is_table)
          .map(group => group.db.table_name)
      ])
      .map(name => name?.toLowerCase())
  );
  const existingNames = account.catalogs
    .flatMap(catalog => catalog.modules)
    .map(module => module.name);
  const catalog = CatalogInfoDto.create();
  catalog.name = catalog.caption = manifest.catalog.name;
  catalog.modules = manifest.catalog.modules.map(source => {
    requireValue(
      !existingTables.has(source.table.toLowerCase()),
      `数据库表名 ${source.table} 已存在`
    );
    existingTables.add(source.table.toLowerCase());
    requireValue(
      !existingNames.includes(source.name),
      `模块名称 ${source.name} 已存在`
    );
    const module = ModuleInfoDto.create();
    module.name = module.caption = source.name;
    module.table_name = source.table;
    module.user_define = true;
    module.groups = source.groups.map((sourceGroup, groupIndex) => {
      const group = GroupInfoDto.create();
      group.name = group.caption = sourceGroup.name;
      group.is_table = sourceGroup.isTable;
      if (group.is_table) {
        group.db.table_name = `${source.table.slice(0, 58)}_D${groupIndex + 1}`;
        requireValue(
          !existingTables.has(group.db.table_name.toLowerCase()),
          `子表名 ${group.db.table_name} 已存在`
        );
        existingTables.add(group.db.table_name.toLowerCase());
      }
      group.fields = sourceGroup.fields.map(sourceField => {
        const field = FieldInfoDto.create();
        field.name = field.caption = sourceField.name;
        field.data.field_name = sourceField.column;
        field.data.data_type = sourceField.type;
        field.data.scale = sourceField.scale ?? 2;
        field.data.size = sourceField.type === "dtFloat" ? 18 : 200;
        field.data.attributesList = sourceField.required ? ["faNotNull"] : [];
        field.data.attributes = `[${field.data.attributesList.join(", ")}]`;
        field.edit.editor = fieldTypes[sourceField.type].editor;
        if (sourceField.multiply) {
          field.data.formula_class_name = "CalcField";
          field.data.formula = {
            formula: sourceField.multiply
              .map(column => {
                const operand = sourceGroup.fields.find(
                  item => item.column === column
                )!;
                const parts = sourceGroup.isTable
                  ? [source.name, sourceGroup.name, operand.name]
                  : [source.name, operand.name];
                return `[${parts.join(".")}]`;
              })
              .join(" * ")
          };
          field.edit.read_only = true;
        }
        return field;
      });
      return group;
    });
    return module;
  });
  return catalog;
}

export function agentAccountKey(account: AccountDto, index: number): string {
  if (account.save_url) return `account:file:${JSON.stringify([account.name, account.save_url])}`;
  // shortcut: 未保存账套没有路径，无 UID 时暂用打开位置，支持未保存账套跨重排恢复时再分配持久标识。
  return `account:draft:${JSON.stringify([account.name, account.uid || index])}`;
}

const navigationProperties = new Set([
  "index",
  "parentIndex",
  "parentRid",
  "catalogRid",
  "caIndex",
  "moIndex",
  "IdIndex",
  "curRoute",
  "curRouteType"
]);

export function accountFingerprint(account: AccountDto): string {
  return JSON.stringify(account, (key, value) =>
    navigationProperties.has(key) ? undefined : value
  );
}
