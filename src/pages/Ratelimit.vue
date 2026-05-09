<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { getRatelimitRules, type RatelimitRule } from '@/api/ratelimit'

const rlQ = useQuery({
  queryKey: ['ratelimit', 'rules'],
  queryFn: getRatelimitRules,
  refetchInterval: 30_000,
})

const enabled = computed(() => rlQ.data.value?.enabled ?? false)
const rules = computed<RatelimitRule[]>(() => rlQ.data.value?.rules ?? [])

// "100/s memory bucket" / "60 / 1m redis_window" — readable summary
// for the table cell instead of two columns of conditionally-empty
// fields.
function specSummary(r: RatelimitRule): string {
  if (r.algorithm === 'memory_bucket') {
    const burst = r.burst ? ` (burst ${r.burst})` : ''
    return `${r.rate ?? ''}${burst}`
  }
  if (r.algorithm === 'redis_window') {
    return `${r.limit ?? 0} / ${r.window ?? ''}`
  }
  return JSON.stringify(r)
}

function keyBySummary(r: RatelimitRule): string {
  return r.key_by.length === 0 ? '全局' : r.key_by.join(' × ')
}
</script>

<template>
  <div class="page">
    <div class="header">
      <h2>限流规则</h2>
      <span class="readonly-badge">只读</span>
    </div>

    <a-alert v-if="!rlQ.isPending.value && !enabled" type="warning" style="margin-bottom: 12px">
      未配置任何限流规则。在 <code>configs/config.yaml</code> 的 <code>rate_limits:</code>
      下加规则后重启网关。
    </a-alert>
    <a-alert v-else type="info" style="margin-bottom: 12px">
      规则按"任一拒绝即拒绝"逻辑评估；触发时返回 429 + <code>Retry-After</code> 头。
      拒绝计数为进程启动后累计；重启归零。
    </a-alert>

    <a-card>
      <a-table
        :data="rules"
        :loading="rlQ.isPending.value || rlQ.isFetching.value"
        row-key="name"
        :pagination="false"
      >
        <template #columns>
          <a-table-column title="规则名" :width="200">
            <template #cell="{ record }">
              <a-tag color="arcoblue">{{ record.name }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="算法" :width="160">
            <template #cell="{ record }">
              <a-tag size="small">{{ record.algorithm }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="速率/窗口" :width="200">
            <template #cell="{ record }"><code>{{ specSummary(record) }}</code></template>
          </a-table-column>
          <a-table-column title="作用维度">
            <template #cell="{ record }">{{ keyBySummary(record) }}</template>
          </a-table-column>
          <a-table-column title="累计拒绝" :width="140" align="right">
            <template #cell="{ record }">
              <a-tag v-if="record.rejects > 0" color="red">{{ record.rejects }}</a-tag>
              <span v-else class="dim">0</span>
            </template>
          </a-table-column>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; }
.header { display: flex; align-items: baseline; gap: 12px; margin-bottom: 16px; }
.header h2 { margin: 0; font-size: 18px; font-weight: 600; }
.readonly-badge { font-size: 12px; color: var(--color-text-3); background: var(--color-fill-2); padding: 2px 8px; border-radius: 4px; }
.dim { color: var(--color-text-4); }
code { font-family: ui-monospace, monospace; font-size: 13px; padding: 2px 6px; background: var(--color-fill-2); border-radius: 3px; }
</style>
