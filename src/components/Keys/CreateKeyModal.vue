<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { Message } from '@arco-design/web-vue'
import { createKey, ALL_SCOPES, type CreateKeyResponse } from '@/api/keys'

const visible = defineModel<boolean>('visible', { required: true })

const queryClient = useQueryClient()

const form = reactive({
  label: '',
  scopes: ['admin:webui'] as string[],
})

const rules = {
  label: [{ required: true, message: '请输入 Label' }],
  scopes: [{ required: true, message: '至少选择一个 scope', type: 'array' as const, minLength: 1 }],
}

const issued = ref<CreateKeyResponse | null>(null)

const createMutation = useMutation({
  mutationFn: () => createKey({ label: form.label.trim(), scopes: form.scopes }),
  onSuccess: (data) => {
    issued.value = data
    queryClient.invalidateQueries({ queryKey: ['keys'] })
  },
})

watch(visible, (v) => {
  if (v) {
    form.label = ''
    form.scopes = ['admin:webui']
    issued.value = null
    createMutation.reset()
  }
})

function onSubmit() {
  if (!form.label.trim() || form.scopes.length === 0) return
  createMutation.mutate()
}

async function onCopy() {
  if (!issued.value) return
  try {
    await navigator.clipboard.writeText(issued.value.key)
    Message.success('已复制到剪贴板')
  } catch {
    Message.warning('复制失败，请手动选中')
  }
}

function onClose() {
  visible.value = false
}
</script>

<template>
  <a-modal
    v-model:visible="visible"
    title="新建 API Key"
    :footer="false"
    :mask-closable="!issued"
    :closable="true"
    width="520px"
  >
    <!-- Step 1: Form -->
    <a-form v-if="!issued" :model="form" :rules="rules" layout="vertical" @submit="onSubmit">
      <a-form-item field="label" label="Label">
        <a-input v-model="form.label" placeholder="如 team-frontend" allow-clear />
      </a-form-item>
      <a-form-item field="scopes" label="Scopes">
        <a-checkbox-group v-model="form.scopes">
          <a-checkbox v-for="s in ALL_SCOPES" :key="s" :value="s">{{ s }}</a-checkbox>
        </a-checkbox-group>
      </a-form-item>
      <a-space style="justify-content: flex-end; width: 100%">
        <a-button @click="onClose">取消</a-button>
        <a-button type="primary" :loading="createMutation.isPending.value" @click="onSubmit">创建</a-button>
      </a-space>
    </a-form>

    <!-- Step 2: Issued key (one-time view) -->
    <div v-else class="issued">
      <a-alert type="warning" :show-icon="true" style="margin-bottom: 16px">
        这是该 key 的<b>唯一一次</b>明文展示，关闭后将无法再查看。请立即复制保存。
      </a-alert>

      <div class="key-row">
        <a-input :model-value="issued.key" readonly />
        <a-button type="primary" @click="onCopy">复制</a-button>
      </div>

      <div class="meta">
        <div><span class="label">ID</span><code>{{ issued.id }}</code></div>
        <div><span class="label">创建于</span>{{ issued.created_at }}</div>
      </div>

      <div style="text-align: right; margin-top: 16px">
        <a-button type="primary" @click="onClose">我已保存</a-button>
      </div>
    </div>
  </a-modal>
</template>

<style scoped>
.issued .key-row {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.meta {
  font-size: 13px;
  color: var(--color-text-2);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.meta .label {
  display: inline-block;
  width: 60px;
  color: var(--color-text-3);
}
.meta code {
  font-family: var(--font-family-code, monospace);
  background: var(--color-fill-2);
  padding: 1px 6px;
  border-radius: 2px;
}
</style>
