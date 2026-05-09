import { request } from './client'

export interface RoutingCondition {
  max_tokens?: number
  min_tokens?: number
  keywords_any?: string[]
  keywords_none?: string[]
}

export interface RoutingRule {
  name: string
  route_to: string
  when: RoutingCondition
  /** Cumulative hit count (process uptime) — see backend stats.go. */
  hits: number
}

export interface RoutingState {
  /** False when the gateway has smart routing turned off entirely
   *  (`routing.enabled: false` or empty rules). The page shows an
   *  empty-state with a hint when this is false. */
  enabled: boolean
  rules: RoutingRule[]
}

export function getRoutingRules() {
  return request<RoutingState>('/admin/routing/rules')
}
