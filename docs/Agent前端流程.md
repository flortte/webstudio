# Agent 前端流程

这份文档给维护 Agent 的开发者使用。后端路由、请求和响应见 [后端接口清单](../agent-backend-docs/后端接口与实现清单.md)。

## 一次模型请求怎么走

```mermaid
flowchart TD
    A[侧栏提交消息] --> B[采集当前账套、选中对象和附件]
    B --> C{选择模型通道}
    C -->|直连| D[请求模型服务]
    C -->|平台| E[请求 Agent SSE]
    D --> F[归一化回复、工具调用和动作]
    E --> F
    F -->|只读工具| G[查询当前内存账套]
    G --> T[直连将结果交给模型，平台将结果回传到原会话]
    T --> F
    F -->|只读结果| H[显示回复或卡片]
    F -->|AgentAction| I[在账套副本预检]
    I -->|符合快捷规则| K[重新预检并写入]
    I -->|需要确认| J[展示变更预览]
    J -->|用户确认| K
    K --> L[记录回执和撤销快照]
```

1. **取上下文。** `submit` 处理入口，`runAiChatPipeline` 取得本轮账套、选中对象、历史和附件。`buildAccountPromptContext` 使用当前内存账套生成全局摘要和命中对象详情，包含未保存的修改。匹配只预取本轮明确提到的名称。字段反查通过只读工具完成。[侧栏入口](../src/components/agent/AgentSidebar.vue) · [账套上下文](../src/utils/agent-account-context.ts) · [名称匹配](../src/utils/agent-account-matching.ts)
2. **调用模型。** `sendAgentChatStream` 按模型配置选择直连或平台。直连用 `buildDirectSystemPrompt` 约定模型输出，平台接收 SSE。两条线路最终提供统一的回复、场景、用量和动作结果。断流或取消时，本轮动作不会进入执行。[传输入口](../src/utils/agent-sse.ts) · [模型配置](../src/utils/agent-model-config.ts) · [直连提示词](../src/utils/agent-prompts.ts)
3. **跑工具。** `executeAccountSchemaTool` 读取当前账套。直连在模型调用循环里附上结果，平台收到 `tool_call` 后把结果提交到 `/agent/chat/tool-result`，由后端继续原 SSE。[工具定义与实现](../src/utils/agent-schema-tools.ts)
4. **决定怎么提交。** `finalizeAiStreamResult` 分流只读卡片、候选和动作。`routeActionsToReceiptOrPreview` 先调用 `preflightAgentActions`，在副本里试跑动作并计算差异。低风险且通过预检才可快捷执行，`linkage_plan` 始终先预览确认。[快捷执行判定](../src/components/agent/agent-action-preview.ts) · [预检与提交](../src/utils/agent-executor.ts)
5. **记录和撤销。** Store 的 `executeActions` 调用 `executeAgentActions`，提交前核对当前账套并重新预检。提交后保存回执和快照，`undoStep` 在校验账套和状态指纹后撤销。会话和附件由各自的管理模块维护。[Agent Store](../src/store/modules/agent.ts) · [会话](../src/components/agent/useAgentSessions.ts) · [附件](../src/components/agent/useAgentAttachments.ts)

快捷执行的回执保存原动作。撤销后可以在回执上重新应用，执行前用当前账套重新预检，若触发联动或拦截则展示最新预览。

「业务空间」根节点下的文件夹对应 `CatalogInfoDto`。空文件夹用 `add_catalog` 的 `catalogName` 形式创建，完整建模清单用 `manifest` 形式。删除使用 `delete_catalog`。预检检查空间外引用，弹窗前复核删除范围，提交时核对弹窗前的账套指纹。成功撤销后可以重新应用原预览，每次删除都需要再次确认。

一个骨架方案可以按父子顺序包含 `add_catalog`、`add_module`、`add_group`。空模块和空字段集分别省略 `groups`、`fields` 或传空数组。导入建模清单时显式使用空数组，预览确认后应用整批变更。

以修改已有字段为例，模型返回 `update_field`，指定 `moduleName`、`fieldName` 和 `patch`。目标字段重名时再提供 `groupName`。`applyFieldAction` 在副本上定位字段、校验属性并应用修改，`buildActionDiffItem` 整理前后差异。最终由提交入口写入并生成回执。

## 新增一个 Action

| 顺序 | 要改什么 |
|---|---|
| 1. 定义协议 | 在 `AgentAction` 联合类型加入动作名和必填参数。用当前账套能唯一确定的名称、字段集或路径定位对象。[动作类型](../src/utils/agent-executor-types.ts) |
| 2. 接收结果 | 在 `KNOWN_ACTION_TYPES` 注册动作名，接通直连的结构化响应和平台的 `actions`、`choices`。参数和对象归属的校验放在执行器。[响应解析](../src/utils/agent-sse.ts) |
| 3. 分派并执行 | 给 `applySingleAction` 增加分支，放进对应的结构、字段、规则或元数据处理函数。复用已有定位与校验，在副本上变更，并记录影响路径、模块和摘要。歧义、缺目标或违反规则用 `PreflightBlockError` 返回原因。[动作处理](../src/utils/agent-executor-handlers.ts) · [共享校验](../src/utils/agent-executor-helpers.ts) |
| 4. 接好预览 | 确认 `buildActionDiffItem` 能展示变化。为可能影响引用、跨模块或结构的动作设置确认要求。通过现有提交入口保存回执与快照。[差异生成](../src/utils/agent-executor-diffs.ts) · [确认条件](../src/components/agent/agent-action-preview.ts) |
| 5. 同步生产方 | 直连需要生成此动作时，更新系统提示词里的参数说明。平台也要生成时，将同一动作协议交给后端。[直连提示词](../src/utils/agent-prompts.ts) |
| 6. 验证 | 先构造动作直接跑预检，用不同账套覆盖成功、缺参数、歧义和目标不存在。再验证预览、实际写入和撤销，最后用模型输出复测。 |

## 常见修改从哪里开始

| 要改的行为 | 先看哪里 |
|---|---|
| 提问路由、卡片展示或确认交互 | [AgentSidebar.vue](../src/components/agent/AgentSidebar.vue) 的 `submit`、`finalizeAiStreamResult` 和 `confirmLinkagePreview` |
| 模块、字典预取或血缘定位 | [账套匹配](../src/utils/agent-account-matching.ts) · [上下文](../src/utils/agent-account-context.ts) · [血缘索引](../src/utils/agent-lineage.ts) |
| 新增或修改只读工具 | [工具注册和执行](../src/utils/agent-schema-tools.ts) 的 `AGENT_SCHEMA_TOOLS` 与 `executeAccountSchemaTool`。平台使用该工具时同步工具名和参数。 |
| 直连与平台分流、流式事件或用量 | [模型配置](../src/utils/agent-model-config.ts) · [流式传输](../src/utils/agent-sse.ts) · [平台请求](../src/api/agent.ts) · [用量归一化](../src/utils/agent-usage.ts) |
| 会话、草稿或附件重试 | [会话管理](../src/components/agent/useAgentSessions.ts) · [附件管理](../src/components/agent/useAgentAttachments.ts) |

改代码后可运行 `npm run build`。有工作区测试文件时运行 `node --test tests/agent-preflight.test.mjs`。该测试目录目前被本地 Git 配置排除，交接回归用例时需要一并提供。
