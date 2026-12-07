<!-- 渲染流式 Markdown 回复，处理代码复制、主题和 HTML 安全过滤。 -->
<template>
  <XMarkdown
    class="agent-xmd"
    :class-name="app.darkMode === 'dark' ? 'x-markdown-dark' : 'x-markdown-light'"
    :content="props.content"
    :streaming="streamingConfig"
    :open-links-in-new-tab="true"
    :escape-raw-html="true"
    :dompurify-config="SAFE_DOMPURIFY_CONFIG"
    :components="markdownComponents"
  />
</template>

<script setup lang="ts">
import { computed, defineComponent, h, ref, type PropType } from "vue";
import { CheckOutlined, CopyOutlined } from "@ant-design/icons-vue";
import { XMarkdown, type DOMNode } from "@ant-design-x-vue/x-markdown";
import "@ant-design-x-vue/x-markdown/themes/light.css";
import "@ant-design-x-vue/x-markdown/themes/dark.css";
import { useClipboard } from "@vueuse/core";
import { message } from "ant-design-vue";
import { useAppStore } from "@/store/modules/app";

const props = withDefaults(
  defineProps<{
    content: string;
    streaming?: boolean;
  }>(),
  {
    streaming: false
  }
);

const app = useAppStore();

const SAFE_DOMPURIFY_CONFIG = {
  FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "style"],
  FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover", "onfocus", "style"]
};

const streamingConfig = computed(() =>
  props.streaming
    ? {
        hasNextChunk: true,
        incompleteMarkdown: "complete" as const,
        incremental: true
      }
    : false
);

function extractDomNodeText(node?: DOMNode): string {
  if (!node) return "";
  if (typeof node.data === "string") return node.data;
  if (!Array.isArray(node.children)) return "";
  return node.children.map(extractDomNodeText).join("");
}

function extractCodeLang(node?: DOMNode): string {
  const codeNode = node?.children?.find(c => c.name === "code") ?? node;
  const cls = codeNode?.attribs?.class || "";
  const dataLang = codeNode?.attribs?.["data-lang"] || "";
  if (dataLang) return dataLang;
  const match = cls.match(/(?:^|\s)(?:language|lang)-([^\s]+)/);
  return match?.[1] || "text";
}

const AgentMarkdownPre = defineComponent({
  name: "AgentMarkdownPre",
  props: {
    domNode: {
      type: Object as PropType<DOMNode>,
      default: undefined
    }
  },
  setup(preProps, { slots }) {
    const copied = ref(false);
    let timer: ReturnType<typeof setTimeout> | null = null;
    const { copy } = useClipboard({ legacy: true });

    const onCopy = async () => {
      const code = extractDomNodeText(preProps.domNode).replace(/\n$/, "");
      if (!code) return;
      try {
        await copy(code);
        copied.value = true;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          copied.value = false;
        }, 1600);
      } catch {
        message.error("复制失败，请手动复制");
      }
    };

    return () => {
      const lang = extractCodeLang(preProps.domNode);
      return h("div", { class: "agent-md-codewrap" }, [
        h("div", { class: "agent-md-codehead" }, [
          h("span", { class: "agent-md-lang" }, lang),
          h(
            "button",
            {
              type: "button",
              class: "agent-md-copybtn",
              onClick: onCopy
            },
            [
              copied.value ? h(CheckOutlined) : h(CopyOutlined),
              h("span", copied.value ? "已复制" : "复制")
            ]
          )
        ]),
        h("pre", { class: "agent-md-pre" }, slots.default?.())
      ]);
    };
  }
});

const markdownComponents = {
  pre: AgentMarkdownPre
};
</script>

<style scoped lang="less">
.agent-xmd {
  --font-size: 13.5px;
  --margin-block: 0 0 8px 0;
  --margin-ul-ol: 0 0 8px 0;
  --padding-ul-ol: 0 0 0 18px;
  --margin-li: 0 0 4px 0;
  --hr-margin: 10px 0;
  --table-margin: 8px 0;
  --td-th-padding: 5px 8px;
  --margin-pre: 0;
  --padding-code: 10px 12px;
  font-size: 13.5px;
  line-height: 1.6;
  word-break: break-word;

  :deep(> :first-child) {
    margin-top: 0;
  }

  :deep(> :last-child) {
    margin-bottom: 0;
  }

  :deep(h1) {
    font-size: 16px;
    line-height: 1.4;
    margin: 10px 0 6px;
  }

  :deep(h2) {
    font-size: 15px;
    line-height: 1.4;
    margin: 10px 0 6px;
  }

  :deep(h3) {
    font-size: 14px;
    line-height: 1.4;
    margin: 8px 0 4px;
  }

  :deep(h4) {
    font-size: 13.5px;
    line-height: 1.4;
    margin: 6px 0 4px;
  }

  :deep(li::marker) {
    font-size: 13px;
    line-height: 1.5;
  }

  :deep(table) {
    display: block;
    overflow-x: auto;
    font-size: 12px;
    box-shadow: none;
  }

  :deep(code:not(pre code)) {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px;
    padding: 1px 5px;
  }

  :deep(.agent-md-codewrap) {
    margin: 8px 0;
    border-radius: 8px;
    border: 1px solid var(--agent-border, rgba(0, 0, 0, 0.1));
    overflow: hidden;
    background: rgba(127, 127, 127, 0.06);
  }

  :deep(.agent-md-codehead) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 10px;
    font-size: 11px;
    color: var(--agent-muted, #888);
    border-bottom: 1px solid var(--agent-border, rgba(0, 0, 0, 0.08));
    background: rgba(127, 127, 127, 0.05);
  }

  :deep(.agent-md-lang) {
    text-transform: uppercase;
    letter-spacing: 0.4px;
    font-weight: 500;
  }

  :deep(.agent-md-copybtn) {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    border: none;
    background: transparent;
    color: inherit;
    cursor: pointer;
    padding: 2px 4px;
    border-radius: 4px;
    font-size: 11px;

    &:hover {
      color: #1677ff;
      background: rgba(22, 119, 255, 0.08);
    }
  }

  :deep(.agent-md-pre) {
    margin: 0;
    padding: 0;
    overflow-x: auto;

    code {
      display: block;
      margin: 0 !important;
      padding: 10px 12px !important;
      border-radius: 0 !important;
      background: transparent !important;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
      white-space: pre;
    }
  }
}
</style>
