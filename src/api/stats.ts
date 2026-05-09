import { request } from './client'

export interface ModelBreakdown {
  provider: string
  model: string
  requests: number
  prompt_tokens: number
  completion_tokens: number
  cost_micro: number
}

export interface StatsSummary {
  /** Currently always "process_uptime" — see spec §5.2. */
  window: string
  /** Real start of the data window (process startup). Use this for
   *  user-facing "since X" copy instead of pretending it's "today". */
  since: string
  as_of: string
  requests_total: number
  errors_4xx: number
  errors_5xx: number
  cost_micro_total: number
  p99_latency_seconds: number
  /** Top 10 (provider, model) pairs by request count, descending.
   *  Empty when no traffic has been seen yet. */
  top_models: ModelBreakdown[]
}

export interface TimeseriesPoint {
  t: string
  success: number
  error: number
}

export interface Timeseries {
  metric: string
  window: string
  step: string
  points: TimeseriesPoint[]
}

export function getSummary(opts: { authOverride?: string; signal?: AbortSignal } = {}) {
  return request<StatsSummary>('/admin/stats/summary', opts)
}

export function getTimeseries(params: { metric?: string; window?: string; step?: string } = {}) {
  return request<Timeseries>('/admin/stats/timeseries', {
    query: {
      metric: params.metric ?? 'qps',
      window: params.window ?? '1h',
      step: params.step ?? '1m',
    },
  })
}
