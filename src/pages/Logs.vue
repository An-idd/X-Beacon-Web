<script setup lang="ts">
import { ref, computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { listLogs, type LogEntry, type StatusFilter } from '@/api/logs'
import { formatDateTime, formatUsd } from '@/lib/format'
import LogDetailDrawer from '@/components/Logs/LogDetailDrawer.vue'

const PAGE_SIZE = 50

// Default range = today (UTC bounds). Backend requires start/end and
// rejects windows > 7d, so the page must NOT load with empty range —
// that would 4xx on first paint. See spec §5.2.
function todayRange(): [string, string] {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date()
  end.setHours(23, 59, 59, 999)
  return [start.toISOString(), end.toISOString()]
}

const filters = ref({
  api_key: '',
  model: '' as string,
  status: 'all' as StatusFilter,
  range: todayRange() as string[],
})

const page = ref(1)
const offset = computed(() => (page.value - 1) * PAGE_SIZE)

const queryKey = computed(() => [
  'logs',
  {
    q: filters.value.api_key,
    model: filters.value.model,
    status: filters.value.status,
    start: filters.value.range[0] ?? '',
    end: filters.value.range[1] ?? '',
    offset: offset.value,
  },
])

const logsQ = useQuery({
  queryKey,
  queryFn: () =>
    listLogs({
      api_key: filters.value.api_key || undefined,
      model: filters.value.model || undefined,
      status: filters.value.status,
      start: filters.value.range[0] || undefined,
      end: filters.value.range[1] || undefined,
      limit: PAGE_SIZE,
      offset: offset.value,
    }),
  placeholderData: (prev) => prev,
})

const MODEL_OPTIONS = [
  { label: '全部', value: '' },
  { label: 'gpt-4o', value: 'gpt-4o' },
  { label: 'gpt-4o-mini', value: 'gpt-4o-mini' },
  { label: 'claude-3-5-sonnet', value: 'claude-3-5-sonnet' },
  { label: 'claude-3-5-haiku', value: 'claude-3-5-haiku' },
]

const STATUS_OPTIONS = [
  { label: '全部', value: 'all' },
  { label: '4xx', value: '4xx' },
  { label: '5xx', value: '5xx' },
]

function setRangeShortcut(kind: 'today' | 'yesterday') {
  const now = new Date()
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  if (kind === 'yesterday') {
    start.setDate(start.getDate() - 1)
    end.setDate(end.getDate() - 1)
  }
  filters.value.range = [start.toISOString(), end.toISOString()]
  page.value = 1
}

function resetFilters() {
  filters.value = { api_key: '', model: '', status: 'all', range: todayRange() }
  page.value = 1
}

function onFilterChange() {
  page.value = 1
}

const pagination = computed(() => ({
  current: page.value,
  pageSize: PAGE_SIZE,
  total: logsQ.data.value?.total ?? 0,
  showTotal: true,
}))

const detailOpen = ref(false)
const detailEntry = ref<LogEntry | null>(null)

function openDetail(record: unknown) {
  detailEntry.value = record as LogEntry
  detailOpen.value = true
}

function statusColor(s: number): 'green' | 'orange' | 'red' | 'gray' {
  if (s >= 500) return 'red'
  if (s >= 400) return 'orange'
  if (s >= 200 && s < 300) return 'green'
  return 'gray'
}
</script>

<template>
  <div class="page">
    <div class="header">
      <h2>请求日志</h2>
    </div>

    <a-card style="margin-bottom: 16px">
      <a-space wrap>
        <a-input
          v-model="filters.api_key"
          placeholder="API Key 前缀"
          allow-clear
          style="width: 200px"
          @input="onFilterChange"
        />
        <a-select
          v-model="filters.model"
          :options="MODEL_OPTIONS"
          placeholder="Model"
          style="width: 180px"
          @change="onFilterChange"
        />
        <a-select
          v-model="filters.status"
          :options="STATUS_OPTIONS"
          placeholder="Status"
          style="width: 120px"
          @change="onFilterChange"
        />
        <a-range-picker
          v-model="filters.range"
          show-time
          style="width: 360px"
          @change="onFilterChange"
        />
        <a-button @click="setRangeShortcut('today')">今天</a-button>
        <a-button @click="setRangeShortcut('yesterday')">昨天</a-button>
        <a-button @click="resetFilters">重置</a-button>
      </a-space>
    </a-card>

    <a-card>
      <a-table
        :data="logsQ.data.value?.items ?? []"
        :loading="logsQ.isPending.value || logsQ.isFetching.value"
        :pagination="pagination"
        row-key="request_id"
        :row-class="() => 'clickable-row'"
        @row-click="openDetail"
        @page-change="(p: number) => (page = p)"
      >
        <template #columns>
          <a-table-column title="Time" :width="170">
            <template #cell="{ record }">{{ formatDateTime(record.started_at) }}</template>
          </a-table-column>
          <a-table-column title="API Key" data-index="api_key_id_preview" :width="120" />
          <a-table-column title="Model" data-index="model" :width="160" />
          <a-table-column title="Provider" data-index="provider" :width="110" />
          <a-table-column title="Status" :width="90">
            <template #cell="{ record }">
              <a-tag :color="statusColor(record.status)" size="small">{{ record.status }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="Latency" :width="100">
            <template #cell="{ record }">{{ record.latency_ms }} ms</template>
          </a-table-column>
          <a-table-column title="Tokens (P+C)" :width="120">
            <template #cell="{ record }">{{ record.prompt_tokens }} + {{ record.completion_tokens }}</template>
          </a-table-column>
          <a-table-column title="Cost" :width="110">
            <template #cell="{ record }">{{ formatUsd(record.cost_micro, 6) }}</template>
          </a-table-column>
        </template>
      </a-table>
    </a-card>

    <LogDetailDrawer v-model:visible="detailOpen" :entry="detailEntry" />
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
}
.header {
  margin-bottom: 16px;
}
.header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}
:deep(.clickable-row) {
  cursor: pointer;
}
</style>
