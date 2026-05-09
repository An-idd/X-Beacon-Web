<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { listProviders, type BreakerState } from '@/api/providers'

const providersQ = useQuery({
  queryKey: ['providers'],
  queryFn: listProviders,
  refetchInterval: 30_000,
})

function breakerColor(s: BreakerState): 'green' | 'orange' | 'red' | 'gray' {
  switch (s) {
    case 'closed': return 'green'
    case 'half_open': return 'orange'
    case 'open': return 'red'
    default: return 'gray'
  }
}

function breakerLabel(s: BreakerState): string {
  switch (s) {
    case 'closed': return '健康'
    case 'half_open': return '探测中'
    case 'open': return '熔断'
    default: return '未知'
  }
}
</script>

<template>
  <div class="page">
    <div class="header">
      <h2>Provider 目录</h2>
      <span class="readonly-badge">只读</span>
    </div>

    <a-alert type="info" style="margin-bottom: 12px">
      显示当前注册的所有 provider + 模型归属 + 熔断器状态 + failover 计数。
      Failover 计数是进程启动后的累计；重启归零。
      规则编辑请编辑 <code>configs/providers.yaml</code> + <code>configs/config.yaml</code> 后重启网关。
    </a-alert>

    <a-card>
      <a-table
        :data="providersQ.data.value ?? []"
        :loading="providersQ.isPending.value || providersQ.isFetching.value"
        row-key="name"
        :pagination="false"
      >
        <template #columns>
          <a-table-column title="Provider" data-index="name" :width="180">
            <template #cell="{ record }">
              <a-tag color="arcoblue">{{ record.name }}</a-tag>
            </template>
          </a-table-column>
          <a-table-column title="供应模型">
            <template #cell="{ record }">
              <a-space wrap>
                <code v-for="m in record.models" :key="m">{{ m }}</code>
                <span v-if="record.models.length === 0" class="dim">—</span>
              </a-space>
            </template>
          </a-table-column>
          <a-table-column title="熔断器" :width="120">
            <template #cell="{ record }">
              <a-tag :color="breakerColor(record.breaker_state)">
                {{ breakerLabel(record.breaker_state) }}
              </a-tag>
            </template>
          </a-table-column>
          <a-table-column title="转出 (failover from)" :width="180" align="right">
            <template #cell="{ record }">
              <a-tag v-if="record.failovers_from > 0" color="orange">
                {{ record.failovers_from }}
              </a-tag>
              <span v-else class="dim">0</span>
            </template>
          </a-table-column>
          <a-table-column title="接管 (failover to)" :width="180" align="right">
            <template #cell="{ record }">
              <a-tag v-if="record.failovers_to > 0" color="green">
                {{ record.failovers_to }}
              </a-tag>
              <span v-else class="dim">0</span>
            </template>
          </a-table-column>
        </template>
      </a-table>
    </a-card>

    <div class="legend">
      <strong>解读</strong>：
      <span><a-tag color="orange" size="small">转出</a-tag> 持续上涨 → 该 provider 在劣化</span>
      ·
      <span><a-tag color="red" size="small">熔断</a-tag> → 该 provider 已被自动隔离，30s 后探测恢复</span>
      ·
      <span><a-tag color="green" size="small">接管</a-tag> 0 → 该备份链路从未被验证过，可能配置错</span>
    </div>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; }
.header { display: flex; align-items: baseline; gap: 12px; margin-bottom: 16px; }
.header h2 { margin: 0; font-size: 18px; font-weight: 600; }
.readonly-badge { font-size: 12px; color: var(--color-text-3); background: var(--color-fill-2); padding: 2px 8px; border-radius: 4px; }
.dim { color: var(--color-text-4); }
code { font-family: ui-monospace, monospace; font-size: 13px; padding: 2px 6px; background: var(--color-fill-2); border-radius: 3px; }
.legend { margin-top: 16px; font-size: 12px; color: var(--color-text-3); display: flex; gap: 8px; flex-wrap: wrap; }
</style>
