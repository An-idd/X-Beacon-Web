import { request } from './client'

export interface LogEntry {
  request_id: string
  started_at: string
  api_key_id: string
  api_key_id_preview: string
  model: string
  provider: string
  status: number
  latency_ms: number
  prompt_tokens: number
  completion_tokens: number
  cost_micro: number
  error_code: string | null
  streamed: boolean
}

export interface ListLogsResponse {
  items: LogEntry[]
  total: number
  next_offset: number | null
}

export type StatusFilter = 'all' | '4xx' | '5xx'

export interface LogFilters {
  api_key?: string
  model?: string
  start?: string
  end?: string
  status?: StatusFilter
  limit?: number
  offset?: number
}

export function listLogs(filters: LogFilters = {}) {
  return request<ListLogsResponse>('/admin/logs', {
    query: {
      api_key: filters.api_key,
      model: filters.model,
      start: filters.start,
      end: filters.end,
      status: filters.status && filters.status !== 'all' ? filters.status : undefined,
      limit: filters.limit ?? 50,
      offset: filters.offset ?? 0,
    },
  })
}
