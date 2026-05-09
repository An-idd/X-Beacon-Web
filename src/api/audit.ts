import { request } from './client'

export interface AuditEntry {
  id: number
  occurred_at: string
  actor_id: string
  actor_label: string
  /** e.g. "key.create", "key.revoke", "pricing.upsert", "pricing.delete". */
  action: string
  target_type: string
  target_id: string
  /** Action-specific JSON. Render as a key/value pair list in the UI. */
  metadata?: Record<string, unknown> | null
  request_id?: string
}

export interface AuditQuery {
  start: string
  end: string
  actor_id?: string
  action?: string
  target_type?: string
  limit?: number
  offset?: number
}

interface AuditListResponse {
  object: 'list'
  items: AuditEntry[]
  total: number
  next_offset: number
}

export function listAudit(q: AuditQuery): Promise<AuditListResponse> {
  return request<AuditListResponse>('/admin/audit', {
    query: {
      start: q.start,
      end: q.end,
      actor_id: q.actor_id || undefined,
      action: q.action || undefined,
      target_type: q.target_type || undefined,
      limit: q.limit ?? 50,
      offset: q.offset ?? 0,
    },
  })
}
