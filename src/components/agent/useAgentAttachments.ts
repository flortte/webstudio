/* 管理附件队列、账套归属、预览地址和有上限的重试缓存。 */
import { onScopeDispose, ref, type Ref } from "vue";
import { message, Upload } from "ant-design-vue";
import { uuid } from "@/utils/uuid";
import type { AttachmentKind, ChatAttachmentMeta, PendingAttachment } from "./agent-chat-types";

export const ATTACHMENT_ACCEPT =
  ".doc,.docx,.pdf,.xls,.xlsx,.csv,.txt,.md,.json,.png,.jpg,.jpeg,.webp,.gif";
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const MAX_PENDING_ATTACHMENTS = 5;
const ALLOWED_ATTACHMENT_EXTS = new Set([
  "doc",
  "docx",
  "pdf",
  "xls",
  "xlsx",
  "csv",
  "txt",
  "md",
  "json",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif"
]);
const MAX_CACHE_BYTES = 50 * 1024 * 1024;
const MAX_CACHE_ENTRIES = 40;
const pad2 = (value: number) => String(value).padStart(2, "0");

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function classifyAttachment(file: File): AttachmentKind | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (file.type.startsWith("image/") || ["png", "jpg", "jpeg", "webp", "gif"].includes(ext)) {
    return "image";
  }
  if (!ALLOWED_ATTACHMENT_EXTS.has(ext)) return null;
  if (ext === "doc" || ext === "docx") return "word";
  if (ext === "pdf") return "pdf";
  if (ext === "xls" || ext === "xlsx") return "excel";
  if (ext === "json") return "json";
  if (ext === "txt" || ext === "md" || ext === "csv") return "text";
  return "file";
}

function normalizeAttachmentName(file: File): string {
  if (file.name && file.name !== "image.png" && file.name.includes(".")) {
    return file.name;
  }
  if (file.type.startsWith("image/")) {
    const subtype = file.type.split("/")[1]?.split(";")[0] || "png";
    const ext = subtype === "jpeg" ? "jpg" : subtype;
    const nowDate = new Date();
    const stamp = `${pad2(nowDate.getHours())}${pad2(nowDate.getMinutes())}${pad2(nowDate.getSeconds())}`;
    return `截图_${stamp}.${ext}`;
  }
  return file.name || "未命名附件";
}

export function getFileVisual(kind: AttachmentKind): { color: string; tag: string } {
  const map: Record<AttachmentKind, { color: string; tag: string }> = {
    image: { color: "#1677ff", tag: "IMG" },
    word: { color: "#1677ff", tag: "DOCX" },
    pdf: { color: "#ff4d4f", tag: "PDF" },
    excel: { color: "#22b35e", tag: "XLSX" },
    json: { color: "#722ed1", tag: "JSON" },
    text: { color: "#8c8c8c", tag: "TXT" },
    file: { color: "#8c8c8c", tag: "FILE" }
  };
  return map[kind];
}

export function useAgentAttachments(options: {
  busy: Readonly<Ref<boolean>>;
  accountKey: Readonly<Ref<string>>;
  onAdded: () => void;
}) {
  const pendingAttachments = ref<PendingAttachment[]>([]);
  const dragOverFooter = ref(false);
  const cache = new Map<string, { file: File; previewUrl?: string; retained: boolean }>();

  function releaseAttachment(id: string) {
    const entry = cache.get(id);
    if (entry?.previewUrl) URL.revokeObjectURL(entry.previewUrl);
    cache.delete(id);
  }

  function trimCache() {
    let size = 0;
    for (const entry of cache.values()) size += entry.file.size;
    const pendingIds = new Set(pendingAttachments.value.map(item => item.id));
    for (const [id, entry] of cache) {
      if (size <= MAX_CACHE_BYTES && cache.size <= MAX_CACHE_ENTRIES) break;
      if (pendingIds.has(id)) continue;
      size -= entry.file.size;
      releaseAttachment(id);
    }
  }

  function clearAttachments() {
    pendingAttachments.value = [];
    for (const id of cache.keys()) releaseAttachment(id);
    dragOverFooter.value = false;
  }

  function takePendingAttachments() {
    const attachments = pendingAttachments.value;
    for (const attachment of attachments) {
      const entry = cache.get(attachment.id);
      if (entry) entry.retained = true;
    }
    pendingAttachments.value = [];
    return attachments;
  }

  function restoreAttachments(items: ChatAttachmentMeta[]) {
    for (const meta of items) {
      if (pendingAttachments.value.some(item => item.id === meta.id)) continue;
      const entry = cache.get(meta.id);
      if (!entry || pendingAttachments.value.length >= MAX_PENDING_ATTACHMENTS) continue;
      pendingAttachments.value.push({ ...meta, file: entry.file, previewUrl: entry.previewUrl, accountKey: options.accountKey.value });
    }
    return items.every(meta => pendingAttachments.value.some(item => item.id === meta.id));
  }

  function filesForRetry(items: ChatAttachmentMeta[]) {
    const files: File[] = [];
    for (const meta of items) {
      const entry = cache.get(meta.id);
      if (!entry) return null;
      files.push(entry.file);
    }
    return files;
  }

  function queueFiles(rawFiles: FileList | File[]) {
    if (options.busy.value) return;
    const list = Array.from(rawFiles);
    if (!list.length) return;

    let added = 0;
    for (const file of list) {
      if (pendingAttachments.value.length >= MAX_PENDING_ATTACHMENTS) {
        message.warning(`单次最多添加 ${MAX_PENDING_ATTACHMENTS} 个附件`);
        break;
      }
      const kind = classifyAttachment(file);
      if (!kind) {
        message.warning(`暂不支持「${file.name || "该文件"}」，请上传 Word、PDF、Excel、JSON、文本或图片`);
        continue;
      }
      if (file.size > MAX_ATTACHMENT_SIZE) {
        message.warning(`「${file.name}」超过 10MB 限制（当前 ${formatFileSize(file.size)}）`);
        continue;
      }
      const duplicate = pendingAttachments.value.some(
        att =>
          att.file.name === file.name &&
          att.file.size === file.size &&
          att.file.lastModified === file.lastModified
      );
      if (duplicate) continue;

      const id = uuid(32);
      const name = normalizeAttachmentName(file);
      const previewUrl =
        kind === "image" ? URL.createObjectURL(file) : undefined;
      cache.set(id, { file, previewUrl, retained: false });
      pendingAttachments.value.push({
        id,
        name,
        size: file.size,
        mime: file.type || "",
        kind,
        file,
        previewUrl,
        accountKey: options.accountKey.value || undefined
      });
      added++;
    }

    if (added > 0) {
      trimCache();
      options.onAdded();
    }
  }

  function handleBeforeUpload(file: File) {
    queueFiles([file]);
    return Upload.LIST_IGNORE;
  }

  function handlePasteFiles(files: FileList) {
    queueFiles(files);
  }

  function handleSenderPaste(event: ClipboardEvent) {
    const plainText = event.clipboardData?.getData("text/plain");
    const files = event.clipboardData?.files;
    if (!plainText || !files?.length) return;
    event.preventDefault();
    queueFiles(files);
  }

  function handleDropFiles(event: DragEvent) {
    dragOverFooter.value = false;
    if (event.dataTransfer?.files?.length) {
      queueFiles(event.dataTransfer.files);
    }
  }

  function removePendingAttachment(id: string) {
    pendingAttachments.value = pendingAttachments.value.filter(att => att.id !== id);
    if (!cache.get(id)?.retained) releaseAttachment(id);
  }

  function getAttachmentPreviewUrl(id: string): string | undefined {
    return cache.get(id)?.previewUrl;
  }

  onScopeDispose(clearAttachments);

  return {
    pendingAttachments, dragOverFooter, handleBeforeUpload, handlePasteFiles, handleSenderPaste, handleDropFiles,
    removePendingAttachment, getAttachmentPreviewUrl, restoreAttachments, takePendingAttachments, filesForRetry, clearAttachments
  };
}
