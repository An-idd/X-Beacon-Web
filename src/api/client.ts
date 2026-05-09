import { ApiError } from '@/lib/errors'

const AUTH_STORAGE_KEY = 'xb-webui-key'

export function getStoredKey(): string | null {
  return localStorage.getItem(AUTH_STORAGE_KEY)
}

export function setStoredKey(key: string): void {
  localStorage.setItem(AUTH_STORAGE_KEY, key)
}

export function clearStoredKey(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY)
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  query?: Record<string, string | number | boolean | null | undefined>
  body?: unknown
  signal?: AbortSignal
  /** Override the stored key (e.g. login probe). */
  authOverride?: string
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  if (!query) return path
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v === null || v === undefined || v === '') continue
    params.append(k, String(v))
  }
  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}

interface OpenAIErrorEnvelope {
  error?: {
    message?: string
    type?: string
    code?: string
  }
}

export async function request<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, signal, authOverride } = opts
  const url = buildUrl(path, query)

  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  const key = authOverride ?? getStoredKey()
  if (key) headers['Authorization'] = `Bearer ${key}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (e) {
    throw new ApiError(0, e instanceof Error ? e.message : 'Network error')
  }

  if (res.status === 204) return undefined as T

  const text = await res.text()
  let parsed: unknown = null
  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      // Non-JSON body — fall through to error path below if not ok.
    }
  }

  if (!res.ok) {
    const env = (parsed ?? {}) as OpenAIErrorEnvelope
    const msg = env.error?.message ?? `Request failed with status ${res.status}`
    throw new ApiError(res.status, msg, env.error?.code ?? null, env.error?.type ?? null)
  }

  return parsed as T
}
