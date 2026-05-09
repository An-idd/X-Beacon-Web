import { request } from './client'

export interface ApiKey {
  id: string
  id_preview: string
  label: string
  scopes: string[]
  created_at: string
  last_used_at: string | null
  revoked_at: string | null
}

export interface ListKeysResponse {
  items: ApiKey[]
  total: number
}

export interface CreateKeyResponse {
  id: string
  /** Plaintext key, returned only on creation. */
  key: string
  created_at: string
}

export interface RevokeKeyResponse {
  id: string
  revoked_at: string
}

export const ALL_SCOPES = [
  'admin:webui',
  'admin:pricing',
  'admin:keys',
  'admin:logs',
] as const

export type Scope = (typeof ALL_SCOPES)[number]

export function listKeys(
  params: { q?: string; limit?: number; offset?: number; include_revoked?: boolean } = {},
) {
  return request<ListKeysResponse>('/admin/keys', {
    query: {
      q: params.q,
      limit: params.limit ?? 50,
      offset: params.offset ?? 0,
      include_revoked: params.include_revoked ? 'true' : undefined,
    },
  })
}

export function createKey(payload: { label: string; scopes: string[] }) {
  return request<CreateKeyResponse>('/admin/keys', {
    method: 'POST',
    body: payload,
  })
}

export function revokeKey(id: string) {
  return request<RevokeKeyResponse>(`/admin/keys/${encodeURIComponent(id)}/revoke`, {
    method: 'POST',
  })
}
