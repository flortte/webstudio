import { computed, toRaw, type Ref } from "vue";
import { message } from "ant-design-vue";
import { useAccountListStore } from "@/store/modules/account";
import { CatalogModuleInfoDto, ReusableRouteDto } from "@/model/account-model";
import type { ActionDiffItem } from "@/utils/agent-executor";
import { AccountHelper } from "@/utils/account-helper";
import { agentAccountKey } from "@/utils/agent-manifest";
import { asChatMessage, getMessageAccountKey, type MessageContext } from "./agent-chat-types";

export function useAgentNavigation(selection: Readonly<Ref<MessageContext["selection"] | null>>) {
  const accounts = useAccountListStore();

  const account = computed(() => accounts.accountList[accounts.accountIndex]);
  const MODULE_SCOPED_ROUTES = new Set([
    "module",
    "groups",
    "group",
    "fill",
    "link",
    "query",
    "design"
  ]);
  const currentModule = computed(() => {
    if (!MODULE_SCOPED_ROUTES.has(accounts.activatedRoute || "")) return undefined;
    return account.value?.catalogs
      .flatMap(catalog => catalog.modules)
      .find(module => module.rid === accounts.curModule?.module?.rid);
  });
  const accountKey = computed(() => {
    const current = account.value;
    // 未保存账套必须有 UID，列表位置可以被新账套复用。
    return current && (current.save_url || current.uid)
      ? agentAccountKey(current, accounts.accountIndex)
      : "";
  });

  function captureContext(): MessageContext {
    return {
      accountName: account.value?.name || "尚未打开账套",
      accountKey: accountKey.value || undefined,
      moduleRid: currentModule.value?.rid || undefined,
      selection: selection.value ? { ...selection.value } : undefined
    };
  }

  function isMessageForCurrentAccount(rawItem: unknown): boolean {
    return Boolean(
      rawItem && accountKey.value && getMessageAccountKey(asChatMessage(rawItem)) === accountKey.value
    );
  }

  function openCheckResultPage(rawItem?: unknown) {
    const item = rawItem ? asChatMessage(rawItem) : undefined;
    if (!account.value) return;
    if (item && !isMessageForCurrentAccount(item)) {
      const ownerName = item.extraInfo?.verifyCard?.accountName || "其他账套";
      message.warning(`该校验结果属于「${ownerName}」，请切回原账套后再查看，或重新校验当前账套`);
      return;
    }
    accounts.selectLeft("check");
    accounts.changeRoute();
  }


  function jumpToOverviewCatalog(
    item: unknown,
    cat: { rid: string; name: string }
  ) {
    if (!account.value) return;
    if (!isMessageForCurrentAccount(item)) {
      message.warning("该概览属于其他账套，请切回原账套后再跳转");
      return;
    }
    const targetCat = account.value.catalogs.find(
      c => (cat.rid && c.rid === cat.rid) || c.name === cat.name
    );
    if (!targetCat) {
      message.warning(`未找到业务空间「${cat.name}」，可能已被重命名或删除`);
      return;
    }
    accounts.selectLeft("catalog", false);
    accounts.changeRoute(
      undefined,
      new ReusableRouteDto(
        targetCat.name as any,
        targetCat.name,
        targetCat.rid,
        true
      )
    );
  }

  function jumpToAccountModule(
    item: unknown,
    modRef: { rid?: string; name: string; section?: "fill" | "link" | "query"; groupRid?: string }
  ) {
    if (!account.value) return;
    if (!isMessageForCurrentAccount(item)) {
      message.warning("该结果属于其他账套，请切回原账套后再跳转");
      return;
    }
    const matches = account.value.catalogs.flatMap((catalog, catalogIndex) =>
      catalog.modules
        .map((module, moduleIndex) => ({ module, moduleIndex, catalog, catalogIndex }))
        .filter(({ module }) => modRef.rid ? module.rid === modRef.rid : module.name === modRef.name)
    );
    if (matches.length !== 1) {
      message.warning(matches.length
        ? `发现多个同名模块「${modRef.name}」，请核对当前账套`
        : `未找到模块「${modRef.name}」，请核对当前账套`);
      return;
    }
    const { module, moduleIndex, catalog, catalogIndex } = matches[0];
    accounts.storeCurModule(
      new CatalogModuleInfoDto(toRaw(module), catalogIndex, moduleIndex, "select", null, toRaw(catalog), accounts.accountIndex),
      false,
      false
    );
    const group = module.groups.find(group => group.rid === modRef.groupRid);
    if (group) {
      accounts.selectLeft("group", false);
      accounts.changeRoute(null, group as any);
      return;
    }
    accounts.selectLeft(modRef.section ?? "module", false);
    accounts.changeRoute(undefined, new ReusableRouteDto(module.name as any, module.name, module.rid, true));
  }


  function jumpToDiffTarget(rawItem: unknown, diff: ActionDiffItem) {
    if (!account.value) return;
    if (!isMessageForCurrentAccount(rawItem)) {
      message.warning("该记录属于其他账套，请切回原账套后再跳转");
      return;
    }
    const acc = account.value;
    if (diff.navKind === "dictionary" || diff.navKind === "dict_field") {
      const dict = (acc.dictionaries || []).find(d => d.name === diff.dictionaryName);
      if (!dict) {
        message.warning(`未找到业务字典「${diff.dictionaryName || diff.targetLabel}」`);
        return;
      }
      const dictField =
        diff.fieldName ? dict.fields?.find(f => f.name === diff.fieldName) : undefined;
      const navTarget = dictField ?? dict;
      accounts.selectLeft("dictionaries-field", false);
      accounts.changeRoute(null, navTarget as any);
      return;
    }

    if (!diff.moduleName) return;
    const catalogs = acc.catalogs || [];
    for (let catalogIndex = 0; catalogIndex < catalogs.length; catalogIndex++) {
      const mods = catalogs[catalogIndex].modules || [];
      const moduleIndex = mods.findIndex(m => m.name === diff.moduleName);
      if (moduleIndex < 0) continue;
      const foundMod = mods[moduleIndex];
      accounts.storeCurModule(
        new CatalogModuleInfoDto(
          toRaw(foundMod),
          catalogIndex,
          moduleIndex,
          "select",
          null,
          toRaw(catalogs[catalogIndex]),
          accounts.accountIndex
        ),
        false,
        false
      );
      if (
        diff.navKind === "fill" ||
        diff.navKind === "link" ||
        diff.navKind === "query"
      ) {
        accounts.selectLeft(diff.navKind, false);
        accounts.changeRoute(null, foundMod as any);
        return;
      }
      if (diff.navKind === "group" || diff.navKind === "field") {
        const grp =
          (diff.groupName &&
            foundMod.groups?.find(g => g.name === diff.groupName)) ||
          (diff.fieldName &&
            foundMod.groups?.find(g =>
              g.fields?.some(f => f.name === diff.fieldName)
            )) ||
          foundMod.groups?.[0];
        if (grp) {
          if (grp.rid && /\d/.test(grp.rid)) {
            void AccountHelper.handleRouteChange(grp.rid);
          } else {
            accounts.selectLeft("group", false);
            accounts.changeRoute(null, grp as any);
          }
          return;
        }
      }
      accounts.selectLeft("module", false);
      accounts.changeRoute(
        undefined,
        new ReusableRouteDto(foundMod.name as any, foundMod.name, foundMod.rid, true)
      );
      return;
    }
    message.warning(`未找到模块「${diff.moduleName}」，可能已被重命名或删除`);
  }


  return {
    account, accountKey, currentModule, captureContext, isMessageForCurrentAccount,
    openCheckResultPage, jumpToOverviewCatalog, jumpToAccountModule, jumpToDiffTarget
  };
}
