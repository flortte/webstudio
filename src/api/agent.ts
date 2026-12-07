/* Agent 平台请求入口，统一同源代理、登录会话续期和 HTTP 错误处理。 */
const baseUrl = (import.meta.env.VITE_AGENT_API_BASE?.trim() || "/basic-api").replace(/\/+$/, "");
const sessionUrl = `${baseUrl}/agent/auth/session`;
let authenticatedLogin = "";
let sessionChange = Promise.resolve();

export function withAgentLock<T>(name: string, operation: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  const locks = globalThis.navigator?.locks;
  return locks ? locks.request(`studio-agent:${name}`, { signal }, operation) : operation();
}

async function checkResponse(response: Response) {
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.message === "string" && error.message
      ? error.message
      : `Agent 服务请求失败 (${response.status})`);
  }
  return response;
}

function establishSession(login: string) {
  const operation = sessionChange.then(() => withAgentLock("auth", async () => {
    if (login !== localStorage.getItem("login_user")) throw new DOMException("登录账号已切换", "AbortError");
    if (authenticatedLogin === login) return;
    const { user, password } = JSON.parse(login);
    if (typeof user !== "string" || !user.trim() || typeof password !== "string" || !password) {
      throw new Error("请登录后使用平台服务");
    }
    if (new URL(sessionUrl, location.href).origin !== location.origin) throw new Error("Agent 平台接口需使用同源代理");
    const response = await fetch(sessionUrl, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user, password })
    });
    await checkResponse(response);
    authenticatedLogin = login;
  }));
  sessionChange = operation.catch(() => {});
  return operation;
}

export function closeAgentSession() {
  authenticatedLogin = "";
  const operation = sessionChange.then(() => withAgentLock("auth", async () => {
    authenticatedLogin = "";
    if (new URL(sessionUrl, location.href).origin !== location.origin) throw new Error("Agent 平台接口需使用同源代理");
    await checkResponse(await fetch(sessionUrl, { method: "DELETE", credentials: "same-origin", keepalive: true }));
  }));
  sessionChange = operation.catch(() => {});
  return operation;
}

export async function agentFetch(path: string, options?: RequestInit): Promise<Response> {
  const login = localStorage.getItem("login_user");
  if (!login) throw new Error("请登录后使用平台服务");
  const request = async () => {
    await establishSession(login);
    options?.signal?.throwIfAborted();
    if (login !== localStorage.getItem("login_user")) throw new DOMException("登录账号已切换", "AbortError");
    return fetch(`${baseUrl}/agent${path}`, { credentials: "same-origin", ...options });
  };
  const response = await request();
  if (response.status !== 401) return checkResponse(response);
  await response.body?.cancel();
  if (authenticatedLogin === login) authenticatedLogin = "";
  return checkResponse(await request());
}

export async function agentJson<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal
): Promise<T> {
  const response = await agentFetch(path, {
    method,
    signal,
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    })
  });
  return response.json() as Promise<T>;
}
