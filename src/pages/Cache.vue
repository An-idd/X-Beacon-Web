<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { getCacheStats } from '@/api/cache'
import { formatDateTime } from '@/lib/format'

const cacheQ = useQuery({
  queryKey: ['cache', 'stats'],
  queryFn: getCacheStats,
  refetchInterval: 30_000,
})

const since = computed(() => {
  const d = cacheQ.data.value
  return d ? `自 ${formatDateTime(d.since)} 起累计` : ''
})

const exactRate = computed(() => formatRate(cacheQ.data.value?.exact.hit_rate))
const semanticRate = computed(() => formatRate(cacheQ.data.value?.semantic.hit_rate))
const threshold = computed(() => {
  const t = cacheQ.data.value?.semantic.threshold
  return t ? t.toFixed(2) : '—'
})

function formatRate(r: number | null | undefined): string {
  if (r == null) return '—'
  return `${(r * 100).toFixed(1)}%`
}

// Histogram is cumulative (Prom convention); convert to per-bucket
// counts for a more readable mini-bar view. Strip the +Inf bucket
// (last entry, identical count to total).
const histogram = computed(() => {
  const buckets = cacheQ.data.value?.semantic.similarity_buckets ?? []
  if (buckets.length === 0) return []
  const finite = buckets.filter((b) => Number.isFinite(b.le))
  let prev = 0
  const out: { le: number; count: number; pct: number }[] = []
  let max = 0
  const deltas: { le: number; count: number }[] = []
  for (const b of finite) {
    const c = Math.max(0, b.count - prev)
    deltas.push({ le: b.le, count: c })
    if (c > max) max = c
    prev = b.count
  }
  for (const d of deltas) {
    out.push({ le: d.le, count: d.count, pct: max > 0 ? (d.count / max) * 100 : 0 })
  }
  return out
})

const totalSamples = computed(() => {
  const last = cacheQ.data.value?.semantic.similarity_buckets.slice(-1)[0]
  return last?.count ?? 0
})
</script>

<template>
  <div class="page">
    <div class="header">
      <div class="header-left">
        <h2>缓存状态</h2>
        <span class="since">{{ since }}</span>
      </div>
    </div>

    <a-grid :cols="4" :col-gap="16" :row-gap="16">
      <a-grid-item>
        <a-card :loading="cacheQ.isPending.value" hoverable>
          <div class="stat-label">精确缓存命中率</div>
          <div class="stat-value primary">{{ exactRate }}</div>
          <div class="stat-sub">
            {{ cacheQ.data.value?.exact.hits ?? 0 }} hits / {{ cacheQ.data.value?.exact.writes ?? 0 }} writes
          </div>
        </a-card>
      </a-grid-item>
      <a-grid-item>
        <a-card :loading="cacheQ.isPending.value" hoverable>
          <div class="stat-label">语义缓存命中率</div>
          <div class="stat-value">{{ semanticRate }}</div>
          <div class="stat-sub">
            {{ cacheQ.data.value?.semantic.hits ?? 0 }} hits / {{ cacheQ.data.value?.semantic.writes ?? 0 }} writes
          </div>
        </a-card>
      </a-grid-item>
      <a-grid-item>
        <a-card :loading="cacheQ.isPending.value" hoverable>
          <div class="stat-label">语义阈值</div>
          <div class="stat-value">{{ threshold }}</div>
          <div class="stat-sub">cosine similarity ≥ 阈值才命中</div>
        </a-card>
      </a-grid-item>
      <a-grid-item>
        <a-card :loading="cacheQ.isPending.value" hoverable>
          <div class="stat-label">语义采样总数</div>
          <div class="stat-value">{{ totalSamples }}</div>
          <div class="stat-sub">命中 + 阈值附近的 miss</div>
        </a-card>
      </a-grid-item>
    </a-grid>

    <a-card style="margin-top: 16px" title="语义相似度分布（hit + below-threshold miss）">
      <div v-if="histogram.length === 0" class="empty">
        没有采样数据。语义缓存启用后，每次查询都会上报最佳邻居的相似度。
      </div>
      <div v-else class="hist">
        <div class="hist-rows">
          <div v-for="b in histogram" :key="b.le" class="hist-row">
            <div class="hist-le">≤ {{ b.le.toFixed(2) }}</div>
            <div class="hist-bar">
              <div class="hist-fill" :style="{ width: b.pct + '%' }"></div>
            </div>
            <div class="hist-count">{{ b.count }}</div>
          </div>
        </div>
        <div class="hist-hint">
          阈值 <strong>{{ threshold }}</strong> 左侧的样本是 miss；右侧是 hit 或可能命中的近邻。
          阈值附近样本多 → 考虑微调阈值（参考
          <code>docs/runbook.md §2.1</code>）。
        </div>
      </div>
    </a-card>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; }
.header { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16px; }
.header-left { display: flex; align-items: baseline; gap: 12px; }
.header h2 { margin: 0; font-size: 18px; font-weight: 600; }
.since { font-size: 12px; color: var(--color-text-3); }
.stat-label { font-size: 13px; color: var(--color-text-3); margin-bottom: 6px; }
.stat-value { font-size: 26px; font-weight: 600; color: var(--color-text-1); line-height: 1.2; }
.stat-value.primary { color: rgb(var(--arcoblue-6)); }
.stat-sub { font-size: 12px; color: var(--color-text-3); margin-top: 6px; }
.hist { font-size: 13px; }
.hist-rows { display: flex; flex-direction: column; gap: 4px; }
.hist-row { display: grid; grid-template-columns: 80px 1fr 80px; align-items: center; gap: 8px; }
.hist-le { color: var(--color-text-3); font-family: ui-monospace, monospace; }
.hist-bar { background: var(--color-fill-2); height: 16px; border-radius: 3px; overflow: hidden; }
.hist-fill { background: rgb(var(--arcoblue-6)); height: 100%; transition: width 200ms ease; }
.hist-count { text-align: right; color: var(--color-text-2); font-variant-numeric: tabular-nums; }
.hist-hint { margin-top: 12px; font-size: 12px; color: var(--color-text-3); }
.empty { color: var(--color-text-3); padding: 24px; text-align: center; }
code { font-family: ui-monospace, monospace; }
</style>
