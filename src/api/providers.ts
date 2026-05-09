import { request } from './client'

export type BreakerState = 'closed' | 'half_open' | 'open' | 'unknown'

export interface ProviderRow {
  name: string
  /** Models whose `owned_by` is this provider. May be empty. */
  models: string[]
  breaker_state: BreakerState
  /** Requests that started here and got handed off to a backup. */
  failovers_from: number
  /** Requests handed TO this provider as backup. */
  failovers_to: number
}

interface ProvidersResponse {
  providers: ProviderRow[]
}

export async function listProviders(): Promise<ProviderRow[]> {
  const r = await request<ProvidersResponse>('/admin/providers')
  return r.providers
}
