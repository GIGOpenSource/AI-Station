/**
 * 前台 HTTP 客户端：与 Vite 开发代理 `/api` 或生产环境 `VITE_API_BASE` 对齐。
 * 需要登录态的请求自动附带 `Authorization: Bearer <access_token>`。
 */
/** 生产环境在构建时注入 API 根路径；开发环境为空字符串，请求走同源 `/api` 代理 */
const base = import.meta.env.VITE_API_BASE ?? "";

/** localStorage 中存放服务端签发的 JWT 键名 */
const TOKEN_KEY = "access_token";

/** 读取当前登录 JWT，未登录返回 null */
export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/** 写入或清除 JWT（登出时传 null） */
export function setAccessToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* 隐私模式等场景可能无法访问 localStorage */
  }
}

/** 构造可选的鉴权头 */
function authHeaders(): HeadersInit {
  const h: Record<string, string> = {};
  const t = getAccessToken();
  if (t) h.Authorization = `Bearer ${t}`;
  return h;
}

/** GET JSON，401/404 等会抛错，由调用方 catch */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    headers: { ...authHeaders() },
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`${path} ${res.status}`);
  }
  return res.json();
}

/** POST JSON，附带鉴权头（登录后提交工具等） */
export async function apiPost<T, B extends object>(path: string, body: B): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`${path} ${res.status}`);
  }
  return res.json();
}

/** POST 但不带 JWT（如匿名场景；当前埋点用独立 fetch） */
export async function apiPostAnonymous<T, B extends object>(
  path: string,
  body: B,
): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`${path} ${res.status}`);
  }
  return res.json();
}
