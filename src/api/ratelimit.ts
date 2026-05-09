import { request } from './client'

export interface RatelimitRule {
  name: string
  algorithm: 'memory_bucket' | 'redis_window' | string
  rate?: string   // memory_bucket: "100/s"
  window?: string // redis_window: "1m0s"
  limit?: number  // redis_window
  burst?: number  // memory_bucket
  key_by: string[]
  rejects: number
}

export interface RatelimitState {
  enabled: boolean
  rules: RatelimitRule[]
}

export function getRatelimitRules() {
  return request<RatelimitState>('/admin/ratelimit/rules')
}
