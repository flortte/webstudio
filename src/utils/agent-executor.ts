/* 在账套副本上预检结构化动作，校验通过后提交变更，并按快照恢复账套或模块。 */
import { toRaw } from "vue";
import { klona } from "klona";
import type { AccountDto } from "@/model/account-model";
import type { MajorCategoryType } from "@/model/properties-model";
import { useAccountListStoreWithOut } from "@/store/modules/account";
import { AccountHelper } from "@/utils/account-helper";
import { buildAccountLineage } from "@/utils/agent-lineage";
import { accountFingerprint, agentAccountKey } from "@/utils/agent-manifest";
import { buildActionDiffItem } from "@/utils/agent-executor-diffs";
import { applySingleAction } from "@/utils/agent-executor-handlers";
import {
  findCircularFormulaNodes,
  findModuleLocation,
  patchModuleFromSnapshot,
  populateAccountLanguages,
  trimVerifyWhitespace
} from "@/utils/agent-executor-helpers";
import {
  PreflightBlockError,
  VALID_EDITORS_BY_TYPE,
  makeBlock,
  type ActionDiffChange,
  type ActionDiffItem,
  type AgentAction,
  type ConditionRuleSpec,
  type ExecuteActionsOptions,
  type ExecuteActionsResult,
  type FieldButtonLinkSpec,
  type FieldComboItemsSpec,
  type FieldFormulaSpec,
  type FieldUpdatePatch,
  type FieldViewSpec,
  type FillRuleSpec,
  type GroupInputSpec,
  type LinkRuleSpec,
  type NewFieldSpec,
  type PreflightActionOutcome,
  type PreflightBlockCode,
  type PreflightBlockedItem,
  type PreflightImpactItem,
  type PreflightResult,
  type QueryRuleSpec,
  type RuleParamSpec,
  type TrimIssueTarget,
  type VerifyDiffSummary,
  type VerifyIssueSnapshot
} from "@/utils/agent-executor-types";

export {
  PreflightBlockError,
  VALID_EDITORS_BY_TYPE,
  patchModuleFromSnapshot,
  populateAccountLanguages,
  trimVerifyWhitespace,
  type ActionDiffChange,
  type ActionDiffItem,
  type AgentAction,
  type ConditionRuleSpec,
  type ExecuteActionsOptions,
  type ExecuteActionsResult,
  type FieldButtonLinkSpec,
  type FieldComboItemsSpec,
  type FieldFormulaSpec,
  type FieldUpdatePatch,
  type FieldViewSpec,
  type FillRuleSpec,
  type GroupInputSpec,
  type LinkRuleSpec,
  type NewFieldSpec,
  type PreflightActionOutcome,
  type PreflightBlockCode,
  type PreflightBlockedItem,
  type PreflightImpactItem,
  type PreflightResult,
  type QueryRuleSpec,
  type RuleParamSpec,
  type TrimIssueTarget,
  type VerifyDiffSummary,
  type VerifyIssueSnapshot
};

function summarizeIssues(account: AccountDto): VerifyIssueSnapshot[] {
  const raw = toRaw(account);
  const res = AccountHelper.checkAccountVerify(raw);
  const list: VerifyIssueSnapshot[] = [];
  for (const [majorKey, items] of Object.entries(res)) {
    const major = majorKey as MajorCategoryType;
    for (const item of items) {
      const level = item.errLevel === "error" ? "error" : "warning";
      const val = item.errValue ? String(item.errValue) : "";
      list.push({
        key: `${major}|${level}|${item.type}|${item.errPath}|${item.errMsg}|${val}`,
        major,
        level,
        path: item.errPath,
        msg: item.errMsg,
        value: val
      });
    }
  }
  return list;
}

/**
 * 对比执行前后原生 checkAccountVerify 问题集合，精准分离历史原有问题与本次新增错误/警告
 */
export function diffVerifyIssues(
  before: AccountDto,
  next: AccountDto
): VerifyDiffSummary {
  const beforeList = summarizeIssues(before);
  const nextList = summarizeIssues(next);
  const beforeCounts = new Map<string, number>();
  const nextCounts = new Map<string, number>();

  for (const item of beforeList) {
    beforeCounts.set(item.key, (beforeCounts.get(item.key) ?? 0) + 1);
  }
  for (const item of nextList) {
    nextCounts.set(item.key, (nextCounts.get(item.key) ?? 0) + 1);
  }

  const newErrors: VerifyIssueSnapshot[] = [];
  const newWarnings: VerifyIssueSnapshot[] = [];
  const seenAdded = new Map<string, number>();
  for (const item of nextList) {
    const diff =
      (nextCounts.get(item.key) ?? 0) - (beforeCounts.get(item.key) ?? 0);
    const pushed = seenAdded.get(item.key) ?? 0;
    if (diff > pushed) {
      seenAdded.set(item.key, pushed + 1);
      if (item.level === "error") newErrors.push(item);
      else newWarnings.push(item);
    }
  }

  let fixedCount = 0;
  for (const [key, count] of beforeCounts.entries()) {
    const remaining = nextCounts.get(key) ?? 0;
    if (count > remaining) fixedCount += count - remaining;
  }

  return {
    beforeErrors: beforeList.filter(i => i.level === "error").length,
    beforeWarnings: beforeList.filter(i => i.level === "warning").length,
    afterErrors: nextList.filter(i => i.level === "error").length,
    afterWarnings: nextList.filter(i => i.level === "warning").length,
    fixedCount,
    newErrors,
    newWarnings
  };
}

/**
 * 纯只读预检：在不修改 store 的前提下逐条校验动作红线、拆分可落库项与拦截项、
 * 计算下游联动影响面与遗漏模块提醒，并预演 checkAccountVerify 差分结果。
 */
export function preflightAgentActions(
  account: AccountDto,
  actions: AgentAction[],
  accountIndex = 0
): PreflightResult {
  const before = klona(toRaw(account)) as AccountDto;
  let working = klona(before) as AccountDto;
  const lineageBefore = buildAccountLineage(before);
  const existingCycles = findCircularFormulaNodes(before);

  const executableActions: AgentAction[] = [];
  const blockedItems: PreflightBlockedItem[] = [];
  const outcomes: PreflightActionOutcome[] = [];
  const touchedPaths = new Set<string>();
  const touchedModules = new Set<string>();
  const touchedFormulaPaths = new Set<string>();

  for (let i = 0; i < actions.length; i++) {
    const action = actions[i];
    const snapshotBeforeAction = klona(working) as AccountDto;
    const prevFormulaPaths = new Set(touchedFormulaPaths);
    const prevTouchedPaths = new Set(touchedPaths);
    const prevTouchedModules = new Set(touchedModules);
    try {
      const { summary } = applySingleAction(
        working,
        action,
        i,
        touchedPaths,
        touchedModules,
        touchedFormulaPaths
      );

      if (touchedFormulaPaths.size > prevFormulaPaths.size) {
        const cycles = findCircularFormulaNodes(working);
        const newCycles = [...touchedFormulaPaths].filter(
          p =>
            !prevFormulaPaths.has(p) && cycles.has(p) && !existingCycles.has(p)
        );
        if (newCycles.length) {
          throw new PreflightBlockError(
            makeBlock(
              i,
              action,
              "CIRCULAR_FORMULA_DEPENDENCY",
              newCycles[0],
              `检测到公式循环依赖：${newCycles.join("、")}`,
              "请调整计算公式引用链，消除循环依赖"
            )
          );
        }
      }
      const diff = buildActionDiffItem(
        snapshotBeforeAction,
        working,
        action,
        i
      );
      executableActions.push(action);
      outcomes.push({
        actionIndex: i,
        action,
        status: "executable",
        summary,
        diff
      });
    } catch (err) {
      working = snapshotBeforeAction;
      touchedPaths.clear();
      prevTouchedPaths.forEach(p => touchedPaths.add(p));
      touchedModules.clear();
      prevTouchedModules.forEach(m => touchedModules.add(m));
      touchedFormulaPaths.clear();
      prevFormulaPaths.forEach(p => touchedFormulaPaths.add(p));
      const blocked =
        err instanceof PreflightBlockError
          ? err.blocked
          : makeBlock(
              i,
              action,
              "INVALID_CONTRACT",
              "",
              err instanceof Error ? err.message : "校验未通过",
              "请检查参数后重试"
            );
      blockedItems.push(blocked);
      outcomes.push({
        actionIndex: i,
        action,
        status: "blocked",
        summary: blocked.reason,
        blocked
      });
    }
  }

  const impactsMap = new Map<
    string,
    { modules: Set<string>; usages: Set<string>; path: Set<string> }
  >();
  const allImpactedDownstream = new Set<string>();
  for (const path of touchedPaths) {
    const targetPrefix = path.includes(".")
      ? path.slice(0, path.indexOf("."))
      : path;
    const matchedEdges = lineageBefore.edges.filter(e => {
      if (e.ownerModule === targetPrefix && e.targetPath !== path) return false;
      return (
        e.targetPath === path ||
        (!path.includes(".") &&
          e.targetModule === path &&
          e.ownerModule !== path)
      );
    });
    if (!matchedEdges.length) continue;
    let bucket = impactsMap.get(path);
    if (!bucket) {
      bucket = { modules: new Set(), usages: new Set(), path: new Set() };
      impactsMap.set(path, bucket);
    }
    for (const edge of matchedEdges) {
      if (edge.ownerModule && edge.ownerModule !== targetPrefix) {
        bucket.modules.add(edge.ownerModule);
        allImpactedDownstream.add(edge.ownerModule);
      }
      bucket.usages.add(edge.kind);
      if (edge.dest_field) bucket.path.add(edge.dest_field);
    }
  }

  const impacts: PreflightImpactItem[] = [...impactsMap.entries()]
    .filter(([, val]) => val.modules.size > 0)
    .map(([targetPath, val]) => ({
      targetPath,
      impactedModules: [...val.modules],
      usages: [...val.usages],
      impactedModulePath: [...val.path]
    }));
  console.log("下游影响", impacts);

  const omittedModules = [...allImpactedDownstream].filter(
    mod => !touchedModules.has(mod)
  );

  const verifyDiff = executableActions.length
    ? diffVerifyIssues(before, working)
    : null;

  return {
    ok: blockedItems.length === 0 && (verifyDiff?.newErrors.length ?? 0) === 0,
    accountKey: agentAccountKey(before, accountIndex),
    accountFingerprint: accountFingerprint(before),
    executableActions,
    blockedItems,
    outcomes,
    impacts,
    omittedModules,
    verifyDiff,
    simulatedAfter: executableActions.length ? working : null
  };
}

function refreshActiveStoreViews(
  accounts: ReturnType<typeof useAccountListStoreWithOut>,
  updated: AccountDto,
  languagesTouched: boolean
) {
  if (languagesTouched) {
    accounts.resetCurProjectStatus();
  }
  const activeRid = accounts.curModule?.module?.rid;
  if (!activeRid) return;
  for (let caIdx = 0; caIdx < (updated.catalogs || []).length; caIdx++) {
    const mods = updated.catalogs[caIdx].modules || [];
    const moIdx = mods.findIndex(m => m.rid === activeRid);
    if (moIdx >= 0) {
      accounts.storeCurModule(
        {
          ...accounts.curModule!,
          catalogIndex: caIdx,
          moduleIndex: moIdx,
          module: klona(mods[moIdx])
        },
        false,
        false
      );
      return;
    }
  }
  accounts.curModule = null;
  accounts.selectLeft("home");
  accounts.changeRoute();
}

/**
 * 统一执行器入口：先执行只读 preflightAgentActions 预检与差分校验，
 * 确认无红线拦截与零新增错误后，再一次性原子写入原项目 useAccountListStore（updateStore -> dbInit）。
 */
export async function executeAgentActions(
  actions: AgentAction[],
  options: ExecuteActionsOptions = {}
): Promise<ExecuteActionsResult> {
  if (!actions.length) {
    throw new Error("没有可执行的变更动作");
  }
  if (
    actions.some(action => action.type === "delete_catalog") &&
    (!options.confirmedCatalogDeletion ||
      !options.expectedAccountKey ||
      !options.expectedFingerprint)
  ) {
    throw new Error("删除业务空间前请预览影响范围并二次确认");
  }
  const accounts = useAccountListStoreWithOut();
  const activeIndex = accounts.accountIndex;
  const activeAccount = accounts.accountList[activeIndex];
  if (!activeAccount) {
    throw new Error("请先打开或创建账套");
  }
  const currentKey = agentAccountKey(activeAccount, activeIndex);
  if (options.expectedAccountKey && options.expectedAccountKey !== currentKey) {
    throw new Error("当前打开账套已切换，请切回原账套后再执行");
  }

  const before = klona(toRaw(activeAccount)) as AccountDto;
  if (
    options.expectedFingerprint &&
    accountFingerprint(before) !== options.expectedFingerprint
  ) {
    throw new Error("账套内容已发生变化，请重新确认后再应用");
  }

  const preflight = preflightAgentActions(before, actions, activeIndex);

  if (!options.allowBlockedPartial && preflight.blockedItems.length > 0) {
    const first = preflight.blockedItems[0];
    throw new Error(`${first.reason}（建议：${first.suggestion}）`);
  }
  if (!preflight.executableActions.length || !preflight.simulatedAfter) {
    const first = preflight.blockedItems[0];
    throw new Error(first?.reason || "没有可通过校验的变更动作");
  }

  const verifyDiff = preflight.verifyDiff!;
  if (!options.allowNewErrors && verifyDiff.newErrors.length > 0) {
    throw new Error(
      `校验未通过（将新增 ${verifyDiff.newErrors.length} 处错误：${verifyDiff.newErrors[0].path} ${verifyDiff.newErrors[0].msg}），已取消写入`
    );
  }

  const next = preflight.simulatedAfter;
  const languagesTouched = preflight.executableActions.some(
    a => a.type === "upsert_languages"
  );
  const summaryLines = preflight.outcomes
    .filter(o => o.status === "executable" && o.summary)
    .map(o => o.summary);
  const diffItems = preflight.outcomes
    .filter(o => o.status === "executable" && o.diff)
    .map(o => o.diff!);

  accounts.setAccountList("set", next, activeIndex, true);
  const committed = klona(
    toRaw(accounts.accountList[activeIndex])
  ) as AccountDto;
  refreshActiveStoreViews(accounts, committed, languagesTouched);

  return {
    before,
    after: committed,
    afterFingerprint: accountFingerprint(committed),
    targetAccountKey: agentAccountKey(committed, activeIndex),
    summaryLines,
    diffItems,
    verifyDiff,
    preflight
  };
}

/**
 * 通过原项目 useAccountListStore 直接回滚到指定历史账套快照
 */
export function restoreAccountSnapshot(
  before: AccountDto,
  expectedAfterFingerprint: string,
  expectedAccountKey: string
): AccountDto {
  const accounts = useAccountListStoreWithOut();
  const activeIndex = accounts.accountIndex;
  const activeAccount = accounts.accountList[activeIndex];
  if (!activeAccount) {
    throw new Error("没有可恢复的目标账套");
  }
  if (agentAccountKey(activeAccount, activeIndex) !== expectedAccountKey) {
    throw new Error("请切回执行变更时的原账套后再撤销");
  }
  if (accountFingerprint(activeAccount) !== expectedAfterFingerprint) {
    throw new Error("账套已有后续修改，请先处理这些修改，避免撤销覆盖");
  }
  const restored = klona(toRaw(before)) as AccountDto;
  accounts.setAccountList("set", restored, activeIndex, true);
  refreshActiveStoreViews(accounts, restored, true);
  return restored;
}

/**
 * 局部模块回滚（用于场景一分批生成后单独撤回指定模块，不覆盖其余模块后续状态）
 */
export function restoreModuleFromSnapshot(
  recordBefore: AccountDto,
  moduleName: string,
  expectedTopAfterFingerprint: string,
  expectedAccountKey: string
): AccountDto {
  const accounts = useAccountListStoreWithOut();
  const activeIndex = accounts.accountIndex;
  const activeAccount = accounts.accountList[activeIndex];
  if (!activeAccount) {
    throw new Error("没有可恢复的目标账套");
  }
  if (agentAccountKey(activeAccount, activeIndex) !== expectedAccountKey) {
    throw new Error("请切回执行变更时的原账套后再撤销");
  }
  if (accountFingerprint(activeAccount) !== expectedTopAfterFingerprint) {
    throw new Error(
      "账套已有后续修改，请先处理这些修改，避免局部回滚覆盖人工编辑"
    );
  }

  const current = klona(toRaw(activeAccount)) as AccountDto;
  const lineage = buildAccountLineage(current);
  const inbound = lineage.edges.filter(
    e => e.ownerModule !== moduleName && e.targetModule === moduleName
  );
  if (inbound.length) {
    const owners = [...new Set(inbound.map(e => e.ownerModule))].join("、");
    throw new Error(
      `无法单独回滚模块「${moduleName}」：已被后续模块「${owners}」引用，请先撤回引用模块或执行整批回滚`
    );
  }

  if (
    !findModuleLocation(recordBefore, moduleName) &&
    !findModuleLocation(current, moduleName)
  ) {
    throw new Error(`当前账套中未找到模块「${moduleName}」`);
  }
  patchModuleFromSnapshot(current, recordBefore, moduleName);

  const diff = diffVerifyIssues(activeAccount, current);
  if (diff.newErrors.length > 0) {
    throw new Error(
      `单独回滚「${moduleName}」会引入 ${diff.newErrors.length} 处校验错误（${diff.newErrors[0].path}），已取消回滚`
    );
  }

  accounts.setAccountList("set", current, activeIndex, true);
  const committed = klona(
    toRaw(accounts.accountList[activeIndex])
  ) as AccountDto;
  refreshActiveStoreViews(accounts, committed, false);
  return committed;
}
