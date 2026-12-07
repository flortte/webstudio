/* 从当前账套的真实名称、标题、翻译和表名提取本轮明确提及的模块与字典。 */
import { toRaw } from "vue";
import type { AccountDto, DictionariesInfoDto, ModuleInfoDto } from "@/model/account-model";

type NamedObject = ModuleInfoDto | DictionariesInfoDto;

export function normalizeAccountObjectName(value: unknown): string {
  return typeof value === "string" ? value.normalize("NFKC").trim().toLowerCase() : "";
}

export function getAccountObjectNames(object: NamedObject): Set<string> {
  const { languages } = object;
  const translations = languages && typeof languages === "object" && !Array.isArray(languages)
    ? Object.values(languages)
    : [];
  return new Set([object.name, object.caption, object.table_name, ...translations].map(normalizeAccountObjectName).filter(Boolean));
}

function findNamedObjects<T extends NamedObject>(objects: T[], promptText?: string): T[] {
  const prompt = normalizeAccountObjectName(promptText);
  if (!prompt) return [];

  const mentions: Array<{ object: T; start: number; end: number }> = [];
  for (const object of objects) {
    for (const name of getAccountObjectNames(object)) {
      const identifier = /^[a-z0-9_$]+$/.test(name);
      for (let start = prompt.indexOf(name); start >= 0; start = prompt.indexOf(name, start + 1)) {
        const end = start + name.length;
        if (identifier && (/[a-z0-9_$]/.test(prompt.charAt(start - 1)) || /[a-z0-9_$]/.test(prompt.charAt(end)))) continue;
        mentions.push({ object, start, end });
      }
    }
  }

  mentions.sort((a, b) => a.start - b.start || b.end - a.end);
  const matched = new Set<T>();
  let outer: (typeof mentions)[number] | undefined;
  for (const mention of mentions) {
    // 同一次提及里的短名称由完整名称覆盖，另一处独立提及仍然有效。
    if (outer && mention.end <= outer.end && (mention.start > outer.start || mention.end < outer.end)) continue;
    matched.add(mention.object);
    if (!outer || mention.end > outer.end) outer = mention;
  }
  return [...matched];
}

export function findMatchedModules(
  account: AccountDto,
  currentModule?: ModuleInfoDto | null,
  promptText?: string
): ModuleInfoDto[] {
  const modules = (toRaw(account).catalogs || []).flatMap(catalog => catalog.modules || []);
  const current = currentModule && toRaw(currentModule);
  return findNamedObjects(modules, promptText)
    .filter(module => module !== current && !(current?.rid && module.rid === current.rid))
    .slice(0, 4);
}

export function findMatchedDictionaries(account: AccountDto, promptText?: string): DictionariesInfoDto[] {
  return findNamedObjects(toRaw(account).dictionaries || [], promptText).slice(0, 3);
}
