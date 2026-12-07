/* 管理直连本地会话与平台会话的历史读取、草稿同步、归档和删除。 */
import { computed, onScopeDispose, ref, watch, type Ref } from "vue";
import { useStorage } from "@vueuse/core";
import { agentJson, withAgentLock } from "@/api/agent";
import { agentModelConfigVersion, loadAgentModelConfig } from "@/utils/agent-model-config";
import { uuid } from "@/utils/uuid";
import type { ChatSession } from "./agent-chat-types";

type SessionSummary = Omit<ChatSession, "messages" | "draft" | "manifest" | "draftAccountKey"> & { messageCount: number };
type SessionMetadata = Pick<ChatSession, "title" | "archived">;

function sessionPath(id: string) {
  return `/sessions/${encodeURIComponent(id)}`;
}

function sessionContent({ messages, draft, draftAccountKey, manifest, manifestId, manifestAccountKey, applied }: ChatSession) {
  return { messages, draft, draftAccountKey, manifest, manifestId, manifestAccountKey, applied };
}

function serializeSession(session: ChatSession) {
  return JSON.stringify(sessionContent(session), (_, value: unknown) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return value;
    const record = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(record).sort().map(key => [key, record[key]]));
  });
}

function fetchRemoteSession(id: string, signal: AbortSignal) {
  return agentJson<ChatSession>(sessionPath(id), "GET", undefined, signal).then(session => {
    if (!session || session.id !== id || !Number.isFinite(session.updatedAt) || !Array.isArray(session.messages)) {
      throw new Error("智能体服务返回了无效的会话");
    }
    return session;
  });
}

export function useAgentSessions(options: {
  userName: Readonly<Ref<string>>;
  open: Readonly<Ref<boolean>>;
  working: Readonly<Ref<boolean>>;
  streaming: Readonly<Ref<boolean>>;
  onContextChange: (userChanged: boolean) => void;
}) {
  const activeId = ref("");
  const sessionLoading = ref(false);
  const sessionSyncError = ref("");
  const localHistories = useStorage<ChatSession[]>("studio-agent-sessions", []);
  const remoteHistories = ref<ChatSession[]>([]);
  const backendSessions = computed(() => {
    agentModelConfigVersion.value;
    return loadAgentModelConfig(options.userName.value).transportMode === "backend";
  });
  const histories = computed(() => backendSessions.value ? remoteHistories.value : localHistories.value);
  const sessions = computed(() => Array.isArray(histories.value)
    ? histories.value.filter(session => session && typeof session.id === "string" &&
        Number.isFinite(session.updatedAt) && Array.isArray(session.messages))
    : []);
  const currentSession = computed(() => sessions.value.find(session => session.id === activeId.value));

  const sessionCounts = ref(new Map<string, number>());
  const deletedIds = new Set<string>();
  let loadedRemoteSessions = new WeakSet<ChatSession>();
  const deletingSessions = new WeakSet<ChatSession>();
  const savedSessionContent = new WeakMap<ChatSession, string>();
  const attemptedSessionContent = new WeakMap<ChatSession, string>();
  const sessionWrites = new WeakMap<ChatSession, Promise<void>>();
  const unsavedSessions = new Set<ChatSession>();
  let requestScope = new AbortController();
  let saveTimer: ReturnType<typeof setTimeout> | undefined;

  function sessionHasMessages(session: ChatSession) {
    return session.messages.length > 0 || (backendSessions.value && (sessionCounts.value.get(session.id) ?? 0) > 0);
  }

  function saveRemoteSession(session: ChatSession) {
    const signal = requestScope.signal;
    const previousWrite = sessionWrites.get(session);
    const write = (previousWrite?.catch(() => {}) ?? Promise.resolve()).then(async () => {
      signal.throwIfAborted();
      if (savedSessionContent.get(session) === serializeSession(session) && !attemptedSessionContent.has(session)) return;

      await withAgentLock(`session:${session.id}`, async () => {
        signal.throwIfAborted();
        const serialized = serializeSession(session);
        const previous = savedSessionContent.get(session);
        let attempted = attemptedSessionContent.get(session);
        if (previous === serialized && attempted === undefined) return;

        if (previous === undefined) {
          // 重试创建时复用首次请求的内容，已存在的 ID 只会返回元数据。
          attempted ??= serialized;
          attemptedSessionContent.set(session, attempted);
          const { id, title, archived, updatedAt } = session;
          await agentJson("/sessions", "POST", { id, title, archived, updatedAt, ...JSON.parse(attempted) }, signal);
        }

        const remote = await fetchRemoteSession(session.id, signal);
        signal.throwIfAborted();
        const remoteContent = serializeSession(remote);
        const content = JSON.parse(serialized) as ReturnType<typeof sessionContent>;
        let updatedAt = remote.updatedAt;
        if (remoteContent !== serialized) {
          if (remoteContent !== previous && remoteContent !== attempted) {
            throw new Error("平台会话已在其他页面更新，本页改动仍保留，暂未同步");
          }
          savedSessionContent.set(session, remoteContent);
          attemptedSessionContent.set(session, serialized);
          const saved = await agentJson<Pick<ChatSession, "id" | "updatedAt">>(sessionPath(session.id), "PUT", content, signal);
          signal.throwIfAborted();
          if (saved.id !== session.id || !Number.isFinite(saved.updatedAt)) throw new Error("智能体服务返回了无效的会话保存结果");
          updatedAt = saved.updatedAt;
        }
        savedSessionContent.set(session, serialized);
        attemptedSessionContent.delete(session);
        sessionCounts.value.set(session.id, content.messages.length);
        if (serialized === serializeSession(session)) session.updatedAt = updatedAt;
      }, signal);
    });
    sessionWrites.set(session, write);
    return write;
  }

  function syncSession(session = currentSession.value) {
    if (!session || !loadedRemoteSessions.has(session) || deletingSessions.has(session) || deletedIds.has(session.id)) return;
    const signal = requestScope.signal;
    unsavedSessions.add(session);
    void saveRemoteSession(session).then(() => {
      if (signal.aborted) return;
      if (savedSessionContent.get(session) === serializeSession(session)) unsavedSessions.delete(session);
      if (!unsavedSessions.size) sessionSyncError.value = "";
    }).catch(error => {
      if (!signal.aborted) sessionSyncError.value = error instanceof Error ? error.message : "会话同步失败";
    });
  }

  async function loadRemoteSessions() {
    const signal = requestScope.signal;
    try {
      const lists = await Promise.all([
        agentJson<SessionSummary[]>("/sessions?archived=false", "GET", undefined, signal),
        agentJson<SessionSummary[]>("/sessions?archived=true", "GET", undefined, signal)
      ]);
      if (signal.aborted) return;
      const known = new Map(remoteHistories.value.map(session => [session.id, session]));
      for (const { messageCount, ...summary } of lists.flat()) {
        if (deletedIds.has(summary.id)) continue;
        const existing = known.get(summary.id);
        if (existing) {
          if (summary.updatedAt < existing.updatedAt) continue;
          const { title, archived, updatedAt } = summary;
          Object.assign(existing, { title, archived, updatedAt });
        } else {
          remoteHistories.value.push({ ...summary, messages: [], draft: "" });
          known.set(summary.id, remoteHistories.value[remoteHistories.value.length - 1]);
        }
        sessionCounts.value.set(summary.id, messageCount);
      }
      if (!unsavedSessions.size) sessionSyncError.value = "";
    } catch (error) {
      if (!signal.aborted) sessionSyncError.value = error instanceof Error ? error.message : "读取会话历史失败";
    }
  }

  function retrySessionSync() {
    if (!backendSessions.value) return;
    for (const session of unsavedSessions) syncSession(session);
    return loadRemoteSessions();
  }

  function ensureSession(title = "新会话") {
    if (currentSession.value) return currentSession.value;
    const session: ChatSession = {
      id: uuid(32), title: title.slice(0, 24), messages: [], draft: "", archived: false, updatedAt: Date.now()
    };
    histories.value.unshift(session);
    activeId.value = session.id;
    const created = histories.value[0];
    if (backendSessions.value) loadedRemoteSessions.add(created);
    return created;
  }

  async function loadSession(id: string) {
    const session = sessions.value.find(item => item.id === id);
    if (!session || !backendSessions.value) return session;
    const loaded = loadedRemoteSessions.has(session);
    const localContent = serializeSession(session);
    if (loaded && (attemptedSessionContent.has(session) || localContent !== savedSessionContent.get(session))) return session;
    const signal = requestScope.signal;
    sessionLoading.value = true;
    try {
      const detail = await fetchRemoteSession(id, signal);
      if (signal.aborted || !backendSessions.value) return;
      if (loaded && (attemptedSessionContent.has(session) || localContent !== serializeSession(session))) return session;
      Object.assign(session, detail, sessionContent(detail));
      loadedRemoteSessions.add(session);
      savedSessionContent.set(session, serializeSession(session));
      return session;
    } catch (error) {
      if (!signal.aborted) throw error;
    } finally {
      sessionLoading.value = false;
    }
  }

  async function updateSessionMetadata(session: ChatSession, patch: Partial<SessionMetadata>) {
    if (!backendSessions.value) {
      Object.assign(session, patch);
      return;
    }
    const signal = requestScope.signal;
    sessionLoading.value = true;
    try {
      if (loadedRemoteSessions.has(session)) await saveRemoteSession(session);
      const saved = await withAgentLock(`session:${session.id}`, () =>
        agentJson<SessionMetadata & { updatedAt: number }>(sessionPath(session.id), "PATCH", patch, signal), signal);
      if (!signal.aborted) Object.assign(session, saved);
    } finally {
      sessionLoading.value = false;
    }
  }

  async function removeSession(session: ChatSession) {
    const source = histories.value;
    if (!source.includes(session)) return false;
    const signal = requestScope.signal;
    clearTimeout(saveTimer);
    deletingSessions.add(session);
    sessionLoading.value = true;
    try {
      if (backendSessions.value) {
        await sessionWrites.get(session)?.catch(() => {});
        await withAgentLock(`session:${session.id}`, () =>
          agentJson(sessionPath(session.id), "DELETE", undefined, signal), signal);
        if (signal.aborted) return false;
        deletedIds.add(session.id);
        unsavedSessions.delete(session);
        sessionCounts.value.delete(session.id);
        if (!unsavedSessions.size) sessionSyncError.value = "";
      }
      const index = source.indexOf(session);
      if (index >= 0) source.splice(index, 1);
      if (source === histories.value && activeId.value === session.id) activeId.value = "";
      return true;
    } finally {
      deletingSessions.delete(session);
      sessionLoading.value = false;
    }
  }

  watch([backendSessions, options.userName], ([useBackend, user], [previousMode, previousUser]) => {
    clearTimeout(saveTimer);
    const userChanged = user !== previousUser;
    if (userChanged) {
      requestScope.abort();
      requestScope = new AbortController();
      remoteHistories.value = [];
      sessionCounts.value.clear();
      deletedIds.clear();
      loadedRemoteSessions = new WeakSet();
      unsavedSessions.clear();
      sessionSyncError.value = "";
    } else if (previousMode && !options.streaming.value) {
      const previousSession = remoteHistories.value.find(session => session.id === activeId.value);
      if (previousSession) syncSession(previousSession);
    }
    activeId.value = "";
    options.onContextChange(userChanged);
    if (useBackend && options.open.value) retrySessionSync();
  });

  watch(options.open, value => {
    if (value) retrySessionSync();
  }, { immediate: true });

  watch(() => backendSessions.value && !options.working.value && !sessionLoading.value ? currentSession.value : undefined, session => {
    clearTimeout(saveTimer);
    if (session && loadedRemoteSessions.has(session)) saveTimer = setTimeout(() => syncSession(session), 400);
  }, { deep: true, flush: "post" });

  onScopeDispose(() => {
    clearTimeout(saveTimer);
    if (!options.streaming.value) syncSession();
  });

  return {
    activeId, backendSessions, currentSession, sessionLoading, sessions, sessionSyncError,
    ensureSession, loadSession, removeSession, retrySessionSync, sessionHasMessages, syncSession, updateSessionMetadata
  };
}
