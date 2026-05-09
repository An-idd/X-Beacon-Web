<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { getSummary, getTimeseries, type ModelBreakdown } from '@/api/stats'
import { formatUsd, formatPercent, formatLatencyMs, formatDateTime } from '@/lib/format'
import QPSChart from '@/components/Charts/QPSChart.vue'

const summaryQ = useQuery({
  queryKey: ['stats', 'summary'],
  queryFn: ({ signal }) => getSummary({ signal }),
  refetchInterval: 30_000,
})

const timeseriesQ = useQuery({
  queryKey: ['stats', 'timeseries', 'qps', '1h', '1m'],
  queryFn: () => getTimeseries({ metric: 'qps', window: '1h', step: '1m' }),
  refetchInterval: 30_000,
})

const errorRate = computed(() => {
  const s = summaryQ.data.value
  if (!s) return '-'
  const errs = s.errors_4xx + s.errors_5xx
  return formatPercent(errs, s.requests_total)
})

const cost = computed(() => {
  const s = summaryQ.data.value
  return s ? formatUsd(s.cost_micro_total, 4) : '-'
})

const p99 = computed(() => {
  const s = summaryQ.data.value
  return s ? formatLatencyMs(s.p99_latency_seconds) : '-'
})

const requests = computed(() => summaryQ.data.value?.requests_total ?? 0)

const asOf = computed(() => {
  const s = summaryQ.data.value
  return s ? `更新于 ${formatDateTime(s.as_of)}` : ''
})

// Process uptime stats (not a 24h rolling window — see spec §2.2).
// Display the real start so users don't read the numbers as "today".
const since = computed(() => {
  const s = summaryQ.data.value
  return s ? `自 ${formatDateTime(s.since)} 起累计` : ''
})

const topModels = computed<ModelBreakdown[]>(() => summaryQ.data.value?.top_models ?? [])
</script>

<template>
  <div class="dashboard">
    <div class="header">
      <div class="header-left">
        <h2>概览</h2>
        <span class="since">{{ since }}</span>
      </div>
      <span class="as-of">{{ asOf }}</span>
    </div>

    <a-grid :cols="4" :col-gap="16" :row-gap="16">
      <a-grid-item>
        <a-card :loading="summaryQ.isPending.value" hoverable>
          <div class="stat-label">累计请求数</div>
          <div class="stat-value primary">{{ requests }}</div>
        </a-card>
      </a-grid-item>
      <a-grid-item>
        <a-card :loading="summaryQ.isPending.value" hoverable>
          <div class="stat-label">累计错误率</div>
          <div class="stat-value">{{ errorRate }}</div>
        </a-card>
      </a-grid-item>
      <a-grid-item>
        <a-card :loading="summaryQ.isPending.value" hoverable>
          <div class="stat-label">累计成本</div>
          <div class="stat-value">{{ cost }}</div>
        </a-card>
      </a-grid-item>
      <a-grid-item>
        <a-card :loading="summaryQ.isPending.value" hoverable>
          <div class="stat-label">P99 延迟</div>
          <div class="stat-value">{{ p99 }}</div>
        </a-card>
      </a-grid-item>
    </a-grid>

    <a-card style="margin-top: 16px" title="过去 1 小时 QPS">
      <a-spin :loading="timeseriesQ.isPending.value" style="display: block">
        <QPSChart :points="timeseriesQ.data.value?.points ?? []" />
      </a-spin>
    </a-card>

    <a-card style="margin-top: 16px" title="Top 模型（按请求数）">
      <a-table
        :data="topModels"
        :loading="summaryQ.isPending.value"
        row-key="model"
        :pagination="false"
      >
        <template #columns>
          <a-table-column title="Model" data-index="model">
            <template #cell="{ record }"><code>{{ record.model }}</code></template>
          </a-table-column>
          <a-table-column title="Provider" data-index="provider" :width="140" />
          <a-table-column title="请求数" :width="120" align="right">
            <template #cell="{ record }">{{ record.requests }}</template>
          </a-table-column>
          <a-table-column title="Tokens (P+C)" :width="160" align="right">
            <template #cell="{ record }">
              {{ record.prompt_tokens }} + {{ record.completion_tokens }}
            </template>
          </a-table-column>
          <a-table-column title="累计成本" :width="140" align="right">
            <template #cell="{ record }">{{ formatUsd(record.cost_micro, 4) }}</template>
          </a-table-column>
        </template>
        <template #empty>
          <div class="dim" style="padding: 16px; text-align: center">
            还没有流量。请向 <code>/v1/chat/completions</code> 发请求后回来。
          </div>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
}
.header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 16px;
}
.header-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
}
.header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-1);
}
.since,
.as-of {
  font-size: 12px;
  color: var(--color-text-3);
}
.stat-label {
  font-size: 13px;
  color: var(--color-text-3);
  margin-bottom: 6px;
}
.stat-value {
  font-size: 26px;
  font-weight: 600;
  color: var(--color-text-1);
  line-height: 1.2;
}
.stat-value.primary {
  color: rgb(var(--arcoblue-6));
}
.dim { color: var(--color-text-3); }
code { font-family: ui-monospace, monospace; font-size: 13px; }
</style>
