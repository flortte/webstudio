---
name: model-explore-and-lineage
description: Read-only exploration of the current WebStudio account JS object (AccountDto) to locate modules, groups, fields, and build an internal cross-module lineage graph across Fills, Links, Queries, formulas, ButtonEdit/ComboBox bindings, and module conditions_config.
---

# 账套模型探索与内部引用关系分析 SOP

> 目标：在 WebStudio 建模前，动态读取当前账套真实 `AccountDto` 元数据，完成定位、解释与模型内部依赖分析（纯只读，不修改任何模型数据）。

## 一、 前置参考
遵循 [01-账套元数据与模型契约](../../docs/01-账套元数据与模型契约.md) 与 [02-业务规则与公式语法规范](../../docs/02-业务规则与公式语法规范.md)。

## 二、 分析步骤

### 步骤 1：定位当前目标对象
读取当前打开账套 JS 对象（`AccountDto`）及当前选中的业务空间/模块/字段组/字段：
1. 记录目标所处的 **业务空间 (`catalog`)**、**模块 (`module.name` / `table_name` / `title_field`)**、**字段组 (`group.name` / `is_table` / `db.table_name`)**。
2. 确定目标字段的规范校验路径：
   - 主表字段（`group.is_table === false`）：`模块名.字段名`
   - 子表字段（`group.is_table === true`）：`模块名.字段组名.字段名`
3. 读取目标字段的 `data`（`data_type`、`type`、`size`、`scale`、`attributesList`、`definition`、`formula_class_name`、`formula`）与 `edit`（`editor`、`read_only`、`link_class_name`、`link`、`items_class_name`、`items`）。

### 步骤 2：构建 `AccountDto` 内部引用边
围绕目标模块名和字段路径扫描全账套 `catalogs[].modules[]`（含模块向 `dictionaries[]` 与系统表的引用）：
1. **Fill 映射边**：遍历所有模块的 `Fills[]`（关注 `properties_class_name`、`properties.output[]` 的 `source_field -> dest_field` 与 `properties.conditions` / `properties.sql`）。
2. **Formula 依赖边**：扫描所有字段的 `CalcField`（`data.formula.formula` 与 `divisor_guard`）、`StatisticField`（`data.formula.formula` 与 `data.formula.conditions`）、虚拟字段 `Temporary`（`data.definition`）以及 `view.foot_calculation_formula`。
3. **Link / Query 边**：扫描 `Links[]`（`properties.module`、`properties.field_name`、`properties.conditions`、`properties.sql`）与 `Queries[]`（`properties.data_link`、`properties.output[]`、`properties.conditions`、`properties.sql`）。
4. **控件引用、高级图像与条件响应边**：扫描其他字段的 `ButtonEdit`（`edit.link_class_name`、`edit.link.object_id` / `object_name` / `edit.object_name`）、`ComboBox`/`CheckComboBox`（`edit.items.field_name`/`conditions`/`sql`），以及模块 `title_field`、`advanced.snapshot`/`thumbnails` 与模块/字段集 `advanced.conditions_config.config.ifElseList` 对目标字段的引用。

### 步骤 3：结构化输出
1. **现状定位**：准确说明对象位置、规范路径及全部关键属性（不猜测未读取的配置）。
2. **上下游引用关系**：清晰列出“数据从哪里来（上游 Fill / 公式来源）”与“波及哪些模块（下游 Fill / 公式 / Link / Query / 控件与条件响应）”。
3. **只读保证**：查询与解释阶段不产生任何账套写入。
