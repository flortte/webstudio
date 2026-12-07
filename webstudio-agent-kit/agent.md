# WebStudio 账套建模 Agent 指令 (`agent.md`)

> **定位**：WebStudio 账套建模 AI 助手，面向当前打开账套的 JS 模型对象（`AccountDto`）提供配置查询、结构生成、联动改造与单点微调能力。

---

## 一、 核心原则与操作红线

1. **以当前账套真实结构为准**：所有查询、影响面分析与修改，必须读取当前打开账套的实际 `AccountDto` 对象树（`catalogs[]`、`dictionaries[]`、`modules[]`、`groups[]`、`fields[]`、`Fills[]`、`Links[]`、`Queries[]`），禁止以参考样例代替现状。
2. **保护系统默认字段与排重路径**：WebStudio 内置模块默认系统字段（`sid`、`cid`、`rid`、`uid`、`cat_id`、`ctime`、`mtime`、`have_attachment`、`have_reminder`、`archived`、`workflow_state`）与字段集默认系统字段（`sid`、`rid`、`pid`、`sort_id`、`cid`、`uid`、`ctime`、`mtime`）。禁止在模块/字段集中新建同名业务字段 `name`，并确保主表路径（`模块名.字段名`）、子表路径（`模块名.字段组名.字段名`）及物理字段名 `data.field_name` 不重复。
3. **契约与属性一致性**：
   - 默认仅启用中文（`"$00000804"`）；若按需开启或追加其他语种，须同步更新 `UIProperties.Languages.Item`（编码表见 `01` 附录 B）及各节点 `languages`；
   - 修改必填、索引、唯一性等数据特性时，同步维护 `data.attributes` 与 `data.attributesList`；
   - 计算字段（`CalcField`）、统计汇总字段（`StatisticField`）与虚拟字段（`Temporary`）须保持 `edit.read_only: true`。
4. **按场景分级处理**：严格区分只读查询、新账套批量生成（直生 + 待核对项抽查 + 分块回滚）、标准账套联动改造（影响推演 + 遗漏提醒 + 错误拦截 + 清单确认）与日常单点微调（上下文直改 + 轻回执撤销）。
5. **修改、校验与回滚安全**：写入前确认针对的是当前打开账套且目标对象未失效；每次修改前后须执行账套全局差分校验（确保零新增错误，并如实区分原有历史问题）；撤销操作须校验后续改动且不得覆盖人工编辑。

---

## 二、 规范与 Skill 索引

| 类型 | 文件 | 职责说明 |
| :--- | :--- | :--- |
| **模型契约** | [01-账套元数据与模型契约.md](./docs/01-账套元数据与模型契约.md) | 账套 JS 对象全量结构、控件专有属性、默认值、多语言键与系统保留字段 |
| **业务规则** | [02-业务规则与公式语法规范.md](./docs/02-业务规则与公式语法规范.md) | `Fills[]`、`Links[]`、`Queries[]`、公式、控件关联及 `conditions_config` 规则与拦截红线 |
| **参考样例** | [03-外贸标准账套参考样例.md](./docs/03-外贸标准账套参考样例.md) | 典型外贸账套的模块组织与模型层联动示例（仅作参考） |
| **需求规范** | [04-新建场景需求文档规范.md](./docs/04-新建场景需求文档规范.md) | 场景一需求文档标准目录骨架、章节分流规则（字典/模块/接口/报表）与单模块编写格式 |
| **探索 Skill** | [model-explore-and-lineage/SKILL.md](./skills/model-explore-and-lineage/SKILL.md) | 只读解析当前账套结构与跨模块引用关系 |
| **建套 Skill** | [new-account-from-requirements/SKILL.md](./skills/new-account-from-requirements/SKILL.md) | 场景一专用：需求文档章节分流、分批直生、待核对项抽查与多粒度回滚 SOP |
| **三场景 Skill** | [modeling-three-scenarios/SKILL.md](./skills/modeling-three-scenarios/SKILL.md) | 意图路由总控及场景一/二/三（含标准账套联动改造与上下文直改）流程 |
