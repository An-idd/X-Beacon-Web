<script setup lang="ts">
import { computed } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { Message } from '@arco-design/web-vue'
import type { ApiKey } from '@/api/keys'
import { revokeKey } from '@/api/keys'
import { formatDateTime } from '@/lib/format'

const props = defineProps<{
  items: ApiKey[]
  total: number
  loading: boolean
  page: number
  pageSize: number
}>()

const emit = defineEmits<{
  (e: 'update:page', page: number): void
}>()

const queryClient = useQueryClient()

const revokeMutation = useMutation({
  mutationFn: (id: string) => revokeKey(id),
  onSuccess: () => {
    Message.success('已撤销')
    queryClient.invalidateQueries({ queryKey: ['keys'] })
  },
})

const pagination = computed(() => ({
  current: props.page,
  pageSize: props.pageSize,
  total: props.total,
  showTotal: true,
}))

function onPageChange(page: number) {
  emit('update:page', page)
}

function statusOf(item: ApiKey): { text: string; color: 'green' | 'red' } {
  return item.revoked_at ? { text: 'revoked', color: 'red' } : { text: 'active', color: 'green' }
}
</script>

<template>
  <a-table
    :data="items"
    :loading="loading"
    :pagination="pagination"
    row-key="id"
    @page-change="onPageChange"
  >
    <template #columns>
      <a-table-column title="ID" data-index="id_preview" :width="120" />
      <a-table-column title="Label" data-index="label" />
      <a-table-column title="Scopes" :width="240">
        <template #cell="{ record }">
          <a-space wrap>
            <a-tag v-for="s in record.scopes" :key="s" size="small">{{ s }}</a-tag>
          </a-space>
        </template>
      </a-table-column>
      <a-table-column title="Created" :width="170">
        <template #cell="{ record }">{{ formatDateTime(record.created_at) }}</template>
      </a-table-column>
      <a-table-column title="Last Used" :width="170">
        <template #cell="{ record }">{{ formatDateTime(record.last_used_at) }}</template>
      </a-table-column>
      <a-table-column title="Status" :width="100">
        <template #cell="{ record }">
          <a-tag :color="statusOf(record).color" size="small">{{ statusOf(record).text }}</a-tag>
        </template>
      </a-table-column>
      <a-table-column title="操作" :width="120" align="center">
        <template #cell="{ record }">
          <a-popconfirm
            v-if="!record.revoked_at"
            content="撤销后不可恢复，确认继续？"
            type="warning"
            ok-text="撤销"
            cancel-text="取消"
            @ok="revokeMutation.mutate(record.id)"
          >
            <a-button
              type="text"
              status="danger"
              size="small"
              :loading="revokeMutation.isPending.value && revokeMutation.variables.value === record.id"
            >
              Revoke
            </a-button>
          </a-popconfirm>
          <span v-else class="muted">—</span>
        </template>
      </a-table-column>
    </template>
  </a-table>
</template>

<style scoped>
.muted {
  color: var(--color-text-3);
}
</style>
