import { request } from './client'

interface CacheLayerStats {
  hits: number
  writes: number
  /** Null when no data yet — UI displays "—" instead of fake 0%. */
  hit_rate?: number | null
}

export interface SimilarityBucket {
  le: number
  count: number
}

export interface CacheStats {
  window: string // "process_uptime"
  since: string
  as_of: string
  exact: CacheLayerStats
  semantic: CacheLayerStats & {
    threshold: number
    similarity_buckets: SimilarityBucket[]
  }
}

export function getCacheStats() {
  return request<CacheStats>('/admin/stats/cache')
}
