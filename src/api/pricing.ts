import { request } from './client'

// Backend stores rates as `*_per_1k` (cost per 1k tokens, in USD as
// a float, plus the same value as integer micro-USD for drift-free
// arithmetic). The UI prefers per-1M-token display because that's
// how OpenAI / Anthropic dashboards quote prices; conversion is a
// pure ×1000 / ÷1000 at the form boundary.
export interface PricingRow {
  model: string
  currency: string
  /** $/1k tokens for prompt input. */
  input_per_1k: number
  /** $/1k tokens for completion output. */
  output_per_1k: number
  input_per_1k_micro: number
  output_per_1k_micro: number
  /** RFC3339; absent on rows that haven't been written yet. */
  updated_at?: string
}

interface ListPricingResponse {
  object: 'list'
  data: PricingRow[]
}

/** Inbound shape for upsert. UI sends per-1M and converts here. */
export interface PricingWrite {
  currency: string
  input_per_1k: number
  output_per_1k: number
}

export async function listPricing(): Promise<PricingRow[]> {
  const r = await request<ListPricingResponse>('/admin/pricing')
  return r.data
}

export function getPricing(model: string) {
  return request<PricingRow>(`/admin/pricing/${encodeURIComponent(model)}`)
}

export function upsertPricing(model: string, body: PricingWrite) {
  return request<PricingRow>(`/admin/pricing/${encodeURIComponent(model)}`, {
    method: 'PUT',
    body,
  })
}

export function deletePricing(model: string) {
  return request<{ deleted: boolean }>(`/admin/pricing/${encodeURIComponent(model)}`, {
    method: 'DELETE',
  })
}

// --- unit conversion helpers ---
// Single source of truth for "the UI quotes per-1M, the backend
// stores per-1k". Tests should assert against these so future
// price-display changes don't drift.

export const TOKENS_PER_DISPLAY_UNIT = 1_000_000
const TOKENS_PER_STORE_UNIT = 1_000
const STORE_TO_DISPLAY = TOKENS_PER_DISPLAY_UNIT / TOKENS_PER_STORE_UNIT // 1000

export function per1kToPerMillion(p: number): number {
  return p * STORE_TO_DISPLAY
}

export function perMillionToPer1k(p: number): number {
  return p / STORE_TO_DISPLAY
}
