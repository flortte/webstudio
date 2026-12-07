---
name: new-account-from-requirements
description: Dedicated Workflow Skill for Scenario 1 (creating a new account from requirements documents, including rough or non-standard Word/PDF/Markdown docs). Classifies chapters into Dictionaries, Business Modules, Non-Modeling Integration/Auth Sections, and Reports, parses inline table group separators and narrative constraints, runs batch generation with a live progress stream, triages missing/ambiguous items into Pending Issues, and supports module-level or full rollback.
---

# 新建场景：需求文档驱动批量建套 SOP

> 适用场景：基于需求文档从零新建账套（支持规范文档，也支持项目人员编写的粗糙/半结构化文档）。  
> 核心策略：**章节精准分流 + 粗糙格式容错解析 + 按模块批次直接生成 + 仅拦高风险项进待核对区 + 模块/整套可回滚**。

## 一、 前置参考
执行前须对齐：
- [01-账套元数据与模型契约](../../docs/01-账套元数据与模型契约.md)
- [02-业务规则与公式语法规范](../../docs/02-业务规则与公式语法规范.md)
- [04-新建场景需求文档规范](../../docs/04-新建场景需求文档规范.md)

---

## 二、 标准化执行步骤

### 步骤 1：目录扫描与章节四分流（先分类，再解析）
读取需求文档目录与概述后，按 [04-新建场景需求文档规范](../../docs/04-新建场景需求文档规范.md) 将全部章节分流为 4 类，并在进度流首步输出简短《解析与分流概览》：
1. **忽略/仅提约束类**（文档说明、总体概述、单点登录等系统认证项）：提取全局约定，不生成模块。
2. **字典专项类**（`业务字典` 及其子节）：映射为 `AccountDto.dictionaries[]`（`DictionariesInfoDto`）。
3. **核心业务建模类**（基础数据空间、销售/采购/仓储/财务等单据空间）：映射为 `AccountDto.catalogs[].modules[]`（主表 + 明细子表）。
4. **待确认/边缘类**（系统集成接口、接口日志、备用字段、管理统计报表等）：
   - 纯集成接口说明跳过不建普通表单，仅提取明确落入业务单据的外部单号/同步状态字段；
   - 统计报表/日志/备用字段等如定义模糊，先记入 **`待核对项`**，不误建垃圾模块。

### 步骤 2：全局预扫描与同名冲突检测
在开始批次生成前，对“字典专项类”和“核心业务建模类”做一次轻量结构预检：
1. **跨章同名模块检测**：若同一模块名出现在不同目录章下（如基础资料和财务管理均出现同一模块名），立即登记为 **`待核对项`（同名模块合并/独立命名确认）**，避免重复生成或静默覆盖。
2. **英文标识自动推导与排重**：文档未提供英文 `table_name` / `field_name` 时自动按中文语义生成唯一 PascalCase 标识；并严格执行 [01-账套元数据与模型契约](../../docs/01-账套元数据与模型契约.md#八-内置系统字段与全局校验红线) 中的非空、系统字段避让与分层排重规则。

### 步骤 3：粗糙单模块正文容错解析（针对“字段表 + 自然段”）
解析每个业务模块章节（`模块描述`、`核心功能描述`、`审批描述`、`字段描述`）时，严格执行以下容错步骤：
1. **识别表内分组行**：遇到 `类型` 为空、描述标注 `标签名（主表单）` / `子表` / `明细` 的表内分隔行时自动切分 `groups[]`；命中子表语义或被《模块描述》标为“子表单”的分组设 `is_table: true`，否则为 `false`。
2. **归一化属性与口语化类型**：
   - 将 `☑`/`√`/`✓`/`是`/`1` 归一为 `true`（映射 `faNotNull`、`faDistinct`、`edit.read_only`）；
   - 将中文类型（`文本`/`数值`/`勾选`/`日期`/`长文本`/`图片`）及字段语义（如 `主页` ➔ `Url`、`金额` ➔ `CurrencyEdit`）映射为合法 `data.data_type`（`BasicDataType`）与 `edit.editor`（`DataEditType`）；
   - 从 `数据来源与字段描述` 中提取下拉选项（➔ `ComboBox` `Strings` `edit.items.items`）或字典/模块关联（➔ `ButtonEdit` `link` 与同步的 `edit.object_name`）及只读同步语义。
3. **自然段反向补漏与噪声剥离**：
   - 扫描《模块描述》与《核心功能描述》，将文字提及但字段表漏列的实体/子表（如“组织作为子表单”“失效日期”）记入 **`待核对项`（建议补建）**；
   - 提取“某状态下禁止被下游 XX 模块引用”为下游 `Fills[]` `conditions` 建议；
   - 剥离纯接口对接、按钮隐藏、外部权限映射等非模型字段描述为备注，不误建业务字段。
4. **残缺模块降级**：若某模块无字段表或无类型列，不阻断整体流程，先按语义生成最小骨架并全部标记进 **`待核对项（低置信度推测）`**。

### 步骤 4：分批次直接生成与进度流反馈
按 **业务字典 ➔ 基础资料空间 ➔ 业务单据空间（按模块批次）** 顺序推进，不弹全量预确认弹窗：
1. 补全必填块 `behavior{}`、`advanced{}`、`table_view_name`/`tag_table_name`、`languages: { "$00000804": "<名称>" }`、控件专有属性、`attributes`/`attributesList` 同步；`CalcField` / `StatisticField` / `Temporary` 字段设 `edit.read_only: true`（动态除数记录 `divisor_guard`）。
2. 每完成一个模块批次即执行契约与校验检查并写入模块级快照，在进度流输出状态（模块名、主/子表数、直落字段数、挂起待核对项数）；若中途某模块失败或停止，**保留已成功的前序批次**，支持重试或局部回滚。
3. 所有模块落成后统一绑定并校验跨模块 `Fills[]`、`Links[]`、`Queries[]`（标准规则显式设 `properties_class_name: "Expression"`）、`StatisticField`、`ButtonEdit` 关联及 `conditions_config` 引用路径（主表 `模块名.字段名`、子表 `模块名.字段组名.字段名`），引用缺失项与新增校验错误统一归入 **`待核对项`**。

### 步骤 5：待核对项抽查、全局差分校验与多粒度回滚
1. 结束时汇总 **`待核对项（N 处需确认）`** 及整套差分校验结果，每条待核对项标明所属模块、问题类别（同名模块/漏写补全/类型歧义/引用缺失/校验错误/边界章节）及 AI 推荐方案，供点开「采纳推荐 / 定位模块手动调整 / 忽略移除」；未清零高危新增错误前可画板预览，但提示处理后再执行保存。
2. 支持按**单个模块批次**局部回滚，或一键回滚**整套批量生成结果**，回滚前校验后续人工编辑冲突。
