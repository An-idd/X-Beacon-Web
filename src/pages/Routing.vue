<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { getRoutingRules, type RoutingRule } from '@/api/routing'

const routingQ = useQuery({
  queryKey: ['routing', 'rules'],
  queryFn: getRoutingRules,
  refetchInterval: 30_000,
})

const enabled = computed(() => routingQ.data.value?.enabled ?? false)
const rules = computed<RoutingRule[]>(() => routingQ.data.value?.rules ?? [])

// Render `when` as a single-line summary instead of a JSON blob —
// admins typing rules in YAML need a quick-glance view of "what
// triggers this", not the full schema.
function summarizeWhen(rule: RoutingRule): string {
  const w = rule.when
  const parts: string[] = []
  if (w.keywords_any?.length) parts.push(`包含 [${w.keywords_any.join(', ')}]`)
  if (w.keywords_none?.length) parts.push(`不含 [${w.keywords_none.join(', ')}]`)
  if (w.min_tokens) parts.push(`tokens ≥ ${w.min_tokens}`)
  if (w.max_tokens) parts.push(`tokens ≤ ${w.max_tokens}`)
  return parts.length ? parts.join(' · ') : '匹配所有'
}
</script>

<template>
  <div class="page">
    <div class="header">
      <h2>智能路由规则</h2>
      <span class="readonly-badge">只读</span>
    </div>

    <a-alert v-if="!routingQ.isPending.value && !enabled" type="warning" style="margin-bottom: 12px">
      智能路由当前已关闭。在 <code>configs/config.yaml</code> 设置 <code>routing.enabled: true</code>
      并配置 <code>routing.rules</code> 后重启网关。
    </a-alert>
    <a-alert v-else-if="!routingQ.isPending.value && enabled && rules.length === 0" type="info" style="margin-bottom: 12px">
      路由已启用但没有规则。请在 <code>configs/config.yaml</code> 的 <code>routing.rules</code> 加配置。
    </a-alert>
    <a-alert v-else type="info" style="margin-bottom: 12px">
      规则按顺序匹配，<strong>首条命中即生效</strong>，不级联。命中次数为进程启动后的累计；重启归零。
      v0.1 不支持在 UI 编辑规则——修改后请重启网关。
    </a-alert>

    <a-card>
      <a-table
        :data="rules"
        :loading="routingQ.isPending.value || routingQ.isFetching.value"
        row-key="name"
        :pagination="false"
      >
        <template #columns>
          <a-table-column title="顺序" :width="70">
            <template #cell="{ rowIndex }">{{ rowIndex + 1 }}</template>
          </a-table-column>
          <a-table-column title="规则名" data-index="name" :width="200">
            <template #cell="{ record }">
              <a-tag color="arcoblue">{{ record.name }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="触发条件">
            <template #cell="{ record }">{{ summarizeWhen(record) }}</template>
          </a-table-column>
          <a-table-column title="路由到" data-index="route_to" :width="200">
            <template #cell="{ record }">
              <code>{{ record.route_to }}</code>
            </template>
          </a-table-column>
          <a-table-column title="累计命中" :width="120" align="right">
            <template #cell="{ record }">
              <a-tag v-if="record.hits > 0" color="green">{{ record.hits }}</a-tag>
              <span v-else class="dim">0</span>
            </template>
          </a-table-column>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
}
.header {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 16px;
}
.header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}
.readonly-badge {
  font-size: 12px;
  color: var(--color-text-3);
  background: var(--color-fill-2);
  padding: 2px 8px;
  border-radius: 4px;
}
.dim {
  color: var(--color-text-4);
}
code {
  font-family: ui-monospace, monospace;
  font-size: 13px;
}
</style>
