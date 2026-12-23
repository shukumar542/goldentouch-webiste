/**
 * Thin fetch wrapper for the backend. Locally /api/v1 is proxied by Vite to backend/;
 * in production VITE_API_URL points at the deployed backend (e.g. https://….vercel.app).
 * Stores the JWT in localStorage and reports 401s so the app can sign out.
 */
const API_ORIGIN = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "")
const BASE = `${API_ORIGIN}/api/v1`

/** Backend file links ("/files/…?sig=") made absolute when the backend is on another domain. */
export const fileUrl = (url: string | null | undefined) =>
  url && url.startsWith("/files/") ? `${API_ORIGIN}${url}` : (url ?? undefined)
const TOKEN_KEY = "gtr.token"

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message)
  }
}

/** "Remember me" keeps the token in localStorage; otherwise only for this tab (sessionStorage). */
export const tokenStore = {
  get: () => window.localStorage.getItem(TOKEN_KEY) ?? window.sessionStorage.getItem(TOKEN_KEY),
  set: (token: string, remember = true) => {
    tokenStore.clear()
    ;(remember ? window.localStorage : window.sessionStorage).setItem(TOKEN_KEY, token)
  },
  /** Swaps in a new token, kept where the old one was ("remember me" or this tab only). */
  replace: (token: string) => tokenStore.set(token, window.localStorage.getItem(TOKEN_KEY) !== null),
  clear: () => {
    window.localStorage.removeItem(TOKEN_KEY)
    window.sessionStorage.removeItem(TOKEN_KEY)
  },
}

let onUnauthorized: () => void = () => {}
/** Called once by the app: what to do when the session is no longer valid. */
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler
}

type Options = { body?: unknown; form?: FormData; auth?: boolean }

async function request<T>(method: string, path: string, { body, form, auth = true }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const token = tokenStore.get()
  if (auth && token) headers.authorization = `Bearer ${token}`
  if (body !== undefined) headers["content-type"] = "application/json"

  let response: Response
  try {
    response = await fetch(BASE + path, { method, headers, body: form ?? (body === undefined ? undefined : JSON.stringify(body)) })
  } catch {
    throw new ApiError(0, "NETWORK", "Cannot reach the server. Check that the backend is running.")
  }
  if (response.status === 204) return undefined as T
  const json = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && auth && token) onUnauthorized()
    const error = json?.error ?? {}
    const detail = Array.isArray(error.details) && error.details[0]?.message ? `: ${error.details[0].message}` : ""
    throw new ApiError(response.status, error.code ?? "ERROR", (error.message ?? `Request failed (${response.status})`) + detail, error.details)
  }
  return json as T
}

type Data<T> = { data: T }
type Page<T> = { data: T[]; meta: { page: number; totalPages: number; total: number } }

export const api = {
  get: <T>(path: string, auth = true) => request<Data<T>>("GET", path, { auth }).then((r) => r.data),
  post: <T>(path: string, body?: unknown, auth = true) => request<Data<T>>("POST", path, { body: body ?? {}, auth }).then((r) => r?.data),
  /** POST that also returns the response's meta (e.g. { emailSent }). */
  postFull: <T, M = Record<string, unknown>>(path: string, body?: unknown) =>
    request<{ data: T; meta?: M }>("POST", path, { body: body ?? {} }),
  put: <T>(path: string, body: unknown) => request<Data<T>>("PUT", path, { body }).then((r) => r.data),
  patch: <T>(path: string, body: unknown) => request<Data<T>>("PATCH", path, { body }).then((r) => r.data),
  del: (path: string) => request<void>("DELETE", path),
  upload: <T>(path: string, form: FormData) => request<Data<T>>("POST", path, { form }).then((r) => r.data),
  /** Follows pagination until every row is loaded. */
  async all<T>(path: string) {
    const rows: T[] = []
    for (let page = 1; ; page++) {
      const sep = path.includes("?") ? "&" : "?"
      const result = await request<Page<T>>("GET", `${path}${sep}page=${page}&limit=100`)
      rows.push(...result.data)
      if (page >= result.meta.totalPages) return rows
    }
  },
}

/** Human message for any error thrown by the API layer. */
export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong")
