<script setup lang="ts">
import { ref, computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { listAudit, type AuditEntry } from '@/api/audit'
import { formatDateTime } from '@/lib/format'

const PAGE_SIZE = 50

// Default range: past 7 days. Audit volume is low so a wide default
// is helpful (operator wants to see "what changed recently" without
// fiddling).
function defaultRange(): [string, string] {
  const end = new Date()
  end.setHours(23, 59, 59, 999)
  const start = new Date()
  start.setDate(start.getDate() - 7)
  start.setHours(0, 0, 0, 0)
  return [start.toISOString(), end.toISOString()]
}

const filters = ref({
  actor_id: '',
  action: '' as string,
  target_type: '' as string,
  range: defaultRange() as string[],
})

const page = ref(1)
const offset = computed(() => (page.value - 1) * PAGE_SIZE)

const auditQ = useQuery({
  queryKey: computed(() => [
    'audit',
    {
      actor: filters.value.actor_id,
      action: filters.value.action,
      target: filters.value.target_type,
      start: filters.value.range[0] ?? '',
      end: filters.value.range[1] ?? '',
      offset: offset.value,
    },
  ]),
  queryFn: () =>
    listAudit({
      actor_id: filters.value.actor_id || undefined,
      action: filters.value.action || undefined,
      target_type: filters.value.target_type || undefined,
      start: filters.value.range[0] || '',
      end: filters.value.range[1] || '',
      limit: PAGE_SIZE,
      offset: offset.value,
    }),
  placeholderData: (prev) => prev,
})

const ACTION_OPTIONS = [
  { label: '全部', value: '' },
  { label: 'key.create', value: 'key.create' },
  { label: 'key.revoke', value: 'key.revoke' },
  { label: 'pricing.upsert', value: 'pricing.upsert' },
  { label: 'pricing.delete', value: 'pricing.delete' },
]

const TARGET_OPTIONS = [
  { label: '全部', value: '' },
  { label: 'api_key', value: 'api_key' },
  { label: 'pricing_rule', value: 'pricing_rule' },
]

function onFilterChange() {
  page.value = 1
}

function resetFilters() {
  filters.value = { actor_id: '', action: '', target_type: '', range: defaultRange() }
  page.value = 1
}

const pagination = computed(() => ({
  current: page.value,
  pageSize: PAGE_SIZE,
  total: auditQ.data.value?.total ?? 0,
  showTotal: true,
}))

function actionColor(a: string): 'green' | 'orange' | 'red' | 'arcoblue' {
  if (a.endsWith('.create') || a.endsWith('.upsert')) return 'green'
  if (a.endsWith('.revoke') || a.endsWith('.delete')) return 'red'
  return 'arcoblue'
}

function metadataPreview(entry: AuditEntry): string {
  if (!entry.metadata) return '—'
  const items: string[] = []
  for (const [k, v] of Object.entries(entry.metadata)) {
    items.push(`${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
  }
  return items.join(' · ')
}
</script>

<template>
  <div class="page">
    <div class="header">
      <h2>审计日志</h2>
    </div>

    <a-alert type="info" style="margin-bottom: 12px">
      记录所有改动 admin 资源的操作（API key 签发/撤销、定价改动等）。
      仅记录"谁、什么时候、做了什么、改了什么对象"，<strong>不记录</strong> prompt / response 内容。
      默认显示过去 7 天，可调到 31 天上限。
    </a-alert>

    <a-card style="margin-bottom: 16px">
      <a-space wrap>
        <a-input
          v-model="filters.actor_id"
          placeholder="Actor ID"
          allow-clear
          style="width: 220px"
          @input="onFilterChange"
        />
        <a-select
          v-model="filters.action"
          :options="ACTION_OPTIONS"
          placeholder="Action"
          style="width: 180px"
          @change="onFilterChange"
        />
        <a-select
          v-model="filters.target_type"
          :options="TARGET_OPTIONS"
          placeholder="Target"
          style="width: 160px"
          @change="onFilterChange"
        />
        <a-range-picker
          v-model="filters.range"
          show-time
          style="width: 360px"
          @change="onFilterChange"
        />
        <a-button @click="resetFilters">重置</a-button>
      </a-space>
    </a-card>

    <a-card>
      <a-table
        :data="auditQ.data.value?.items ?? []"
        :loading="auditQ.isPending.value || auditQ.isFetching.value"
        :pagination="pagination"
        row-key="id"
        @page-change="(p: number) => (page = p)"
      >
        <template #columns>
          <a-table-column title="Time" :width="170">
            <template #cell="{ record }">{{ formatDateTime(record.occurred_at) }}</template>
          </a-table-column>
          <a-table-column title="Actor" :width="220">
            <template #cell="{ record }">
              <a-tag color="arcoblue">{{ record.actor_label || record.actor_id }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="Action" :width="180">
            <template #cell="{ record }">
              <a-tag :color="actionColor(record.action)">{{ record.action }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="Target" :width="220">
            <template #cell="{ record }">
              <span>{{ record.target_type }}</span>
              ·
              <code>{{ record.target_id }}</code>
            </template>
          </a-table-column>
          <a-table-column title="Metadata">
            <template #cell="{ record }">
              <span class="meta">{{ metadataPreview(record) }}</span>
            </template>
          </a-table-column>
        </template>
        <template #empty>
          <div class="dim" style="padding: 16px; text-align: center">
            无记录。试试缩小过滤条件或扩大时间范围。
          </div>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; }
.header { margin-bottom: 16px; }
.header h2 { margin: 0; font-size: 18px; font-weight: 600; }
.dim { color: var(--color-text-3); }
.meta { color: var(--color-text-2); font-size: 12px; }
code { font-family: ui-monospace, monospace; font-size: 13px; padding: 2px 6px; background: var(--color-fill-2); border-radius: 3px; }
</style>
