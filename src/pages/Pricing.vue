<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useQuery, useQueryClient, useMutation } from '@tanstack/vue-query'
import { Message } from '@arco-design/web-vue'
import {
  listPricing,
  upsertPricing,
  deletePricing,
  per1kToPerMillion,
  perMillionToPer1k,
  type PricingRow,
} from '@/api/pricing'
import { formatDateTime } from '@/lib/format'

const qc = useQueryClient()

const pricingQ = useQuery({
  queryKey: ['pricing'],
  queryFn: listPricing,
})

// Display rows hold per-1M (UI unit). Reactive table data binds to
// the backend's per-1k via a computed projection so refetches
// always update without us re-mapping by hand.
const rows = computed<PricingRow[]>(() => pricingQ.data.value ?? [])

// --- upsert modal ----------------------------------------------------
const editVisible = ref(false)
const editIsNew = ref(false)
type EditState = {
  model: string
  currency: string
  inputPerMillion: number
  outputPerMillion: number
}
const edit = reactive<EditState>({
  model: '',
  currency: 'USD',
  inputPerMillion: 0,
  outputPerMillion: 0,
})

function openCreate() {
  editIsNew.value = true
  edit.model = ''
  edit.currency = 'USD'
  edit.inputPerMillion = 0
  edit.outputPerMillion = 0
  editVisible.value = true
}

function openEdit(row: PricingRow) {
  editIsNew.value = false
  edit.model = row.model
  edit.currency = row.currency
  edit.inputPerMillion = per1kToPerMillion(row.input_per_1k)
  edit.outputPerMillion = per1kToPerMillion(row.output_per_1k)
  editVisible.value = true
}

const upsertM = useMutation({
  mutationFn: () =>
    upsertPricing(edit.model, {
      currency: edit.currency,
      input_per_1k: perMillionToPer1k(edit.inputPerMillion),
      output_per_1k: perMillionToPer1k(edit.outputPerMillion),
    }),
  onSuccess: () => {
    Message.success(editIsNew.value ? '已创建' : '已更新')
    editVisible.value = false
    qc.invalidateQueries({ queryKey: ['pricing'] })
  },
  onError: (err: Error) => {
    Message.error(err.message)
  },
})

function submitEdit() {
  if (!edit.model.trim()) {
    Message.warning('Model 必填')
    return
  }
  if (edit.inputPerMillion < 0 || edit.outputPerMillion < 0) {
    Message.warning('费率必须 ≥ 0')
    return
  }
  upsertM.mutate()
}

// --- delete ----------------------------------------------------------
const deleteM = useMutation({
  mutationFn: (model: string) => deletePricing(model),
  onSuccess: () => {
    Message.success('已删除')
    qc.invalidateQueries({ queryKey: ['pricing'] })
  },
  onError: (err: Error) => {
    Message.error(err.message)
  },
})
</script>

<template>
  <div class="page">
    <div class="header">
      <h2>定价管理</h2>
      <a-button type="primary" @click="openCreate">新增 Pricing</a-button>
    </div>

    <a-alert type="info" style="margin-bottom: 12px">
      展示与编辑单位为 <strong>$ / 1M tokens</strong>（与 OpenAI / Anthropic dashboard 一致）。
      底层存储是 per-1k；保存时自动 ×1000 转换。
    </a-alert>

    <a-card>
      <a-table
        :data="rows"
        :loading="pricingQ.isPending.value || pricingQ.isFetching.value"
        row-key="model"
        :pagination="false"
      >
        <template #columns>
          <a-table-column title="Model" data-index="model" />
          <a-table-column title="Currency" data-index="currency" :width="100" />
          <a-table-column title="Input ($/1M)" :width="140">
            <template #cell="{ record }">
              {{ per1kToPerMillion(record.input_per_1k).toFixed(2) }}
            </template>
          </a-table-column>
          <a-table-column title="Output ($/1M)" :width="140">
            <template #cell="{ record }">
              {{ per1kToPerMillion(record.output_per_1k).toFixed(2) }}
            </template>
          </a-table-column>
          <a-table-column title="Updated" :width="180">
            <template #cell="{ record }">
              {{ record.updated_at ? formatDateTime(record.updated_at) : '-' }}
            </template>
          </a-table-column>
          <a-table-column title="操作" :width="160" align="right">
            <template #cell="{ record }">
              <a-space>
                <a-button size="small" @click="openEdit(record)">编辑</a-button>
                <a-popconfirm
                  :content="`删除 ${record.model} 的定价？`"
                  type="warning"
                  @ok="deleteM.mutate(record.model)"
                >
                  <a-button size="small" status="danger">删除</a-button>
                </a-popconfirm>
              </a-space>
            </template>
          </a-table-column>
        </template>
      </a-table>
    </a-card>

    <a-modal
      v-model:visible="editVisible"
      :title="editIsNew ? '新增 Pricing' : `编辑 ${edit.model}`"
      :ok-loading="upsertM.isPending.value"
      :on-before-ok="(() => { submitEdit(); return false })"
      @cancel="editVisible = false"
    >
      <a-form :model="edit" layout="vertical">
        <a-form-item label="Model" required>
          <a-input
            v-model="edit.model"
            placeholder="e.g. gpt-4o-mini"
            :disabled="!editIsNew"
          />
        </a-form-item>
        <a-form-item label="Currency">
          <a-input v-model="edit.currency" placeholder="USD" />
        </a-form-item>
        <a-form-item label="Input ($/1M tokens)" required>
          <a-input-number
            v-model="edit.inputPerMillion"
            :precision="2"
            :min="0"
            :step="0.01"
            style="width: 200px"
          />
        </a-form-item>
        <a-form-item label="Output ($/1M tokens)" required>
          <a-input-number
            v-model="edit.outputPerMillion"
            :precision="2"
            :min="0"
            :step="0.01"
            style="width: 200px"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}
</style>
