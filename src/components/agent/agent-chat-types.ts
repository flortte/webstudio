/* 定义聊天消息、会话快照和消息内的附件、预览、回执等数据结构。 */
import type { AgentChoiceOption, AgentToolTraceItem } from "@/utils/agent-sse";
import type { ActionDiffItem, AgentAction, PreflightBlockedItem, PreflightImpactItem } from "@/utils/agent-executor";
import type { LineageCardData, SelectionContext, VerifyCardData, VerifyFixPreviewPlan } from "@/utils/agent-lineage";
import type { AgentManifest } from "@/utils/agent-manifest";
import type { AgentTurnUsage } from "@/utils/agent-usage";

export interface MessageContext {
  accountName: string;
  accountKey?: string;
  moduleRid?: string;
  selection?: SelectionContext;
}
export type AttachmentKind =
  | "image"
  | "word"
  | "pdf"
  | "excel"
  | "json"
  | "text"
  | "file";
export interface ChatAttachmentMeta {
  id: string;
  name: string;
  size: number;
  mime: string;
  kind: AttachmentKind;
}
export interface PendingAttachment extends ChatAttachmentMeta {
  file: File;
  previewUrl?: string;
  accountKey?: string;
}
export interface StepReceiptData {
  snapshotId?: string;
  accountKey: string;
  moduleName?: string;
  reapply?: { label: string; actions: AgentAction[] };
  summaryLines: string[];
  diffs?: ActionDiffItem[];
  newErrorsCount: number;
  newWarningsCount: number;
  totalErrorsAfter: number;
  undone?: boolean;
}
export interface ChoiceOptionMeta extends AgentChoiceOption {
  selected?: boolean;
}
export interface LinkagePreviewData {
  title: string;
  actions: AgentAction[];
  executableActions: AgentAction[];
  executableSummaries: string[];
  diffs?: ActionDiffItem[];
  blockedItems: PreflightBlockedItem[];
  impacts: PreflightImpactItem[];
  omittedModules: string[];
  newErrorsCount: number;
  newErrorsPreview: string[];
  accountKey: string;
  moduleName?: string;
  applied?: boolean;
  rejected?: boolean;
}
export interface ThinkingTraceData {
  startedAt: number;
  finishedAt?: number;
  elapsedSeconds?: number;
  stage: string;
  steps: Array<{ stage: string; atSec: number }>;
  toolTraces?: AgentToolTraceItem[];
  reasoningText?: string;
  collapsed?: boolean;
}
export interface ChatMessage {
  key: string;
  role: string;
  content: string;
  createdAt: number;
  context?: MessageContext;
  inReplyTo?: string;
  extraInfo?: {
    manifestId?: string;
    showCheckPageBtn?: boolean;
    verifyCard?: VerifyCardData;
    verifyFingerprint?: string;
    verifyAccountKey?: string;
    fixPlan?: VerifyFixPreviewPlan;
    lineageCard?: LineageCardData;
    attachments?: ChatAttachmentMeta[];
    stepReceipt?: StepReceiptData;
    choices?: ChoiceOptionMeta[];
    choiceResolved?: boolean;
    linkagePreview?: LinkagePreviewData;
    needsModelConfig?: boolean;
    streaming?: boolean;
    thinking?: ThinkingTraceData;
    usage?: AgentTurnUsage;
    costExpanded?: boolean;
    callsExpanded?: boolean;
    retryPrompt?: string;
    retrySkipMatch?: boolean;
  };
}
export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  manifest?: AgentManifest;
  manifestId?: string;
  applied?: boolean;
  updatedAt: number;
  draft: string;
  draftAccountKey?: string;
  archived: boolean;
  manifestAccountKey?: string;
}

export function asChatMessage(item: unknown): ChatMessage {
  return item as ChatMessage;
}

export function getMessageAccountKey(item: ChatMessage): string | undefined {
  return (
    item.extraInfo?.stepReceipt?.accountKey ||
    item.extraInfo?.linkagePreview?.accountKey ||
    item.extraInfo?.verifyAccountKey ||
    item.context?.accountKey
  );
}
