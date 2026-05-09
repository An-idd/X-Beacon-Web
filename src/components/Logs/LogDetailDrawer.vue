<script setup lang="ts">
import { computed } from 'vue'
import type { LogEntry } from '@/api/logs'
import { formatDateTime, formatUsd } from '@/lib/format'

const props = defineProps<{
  entry: LogEntry | null
}>()

const visible = defineModel<boolean>('visible', { required: true })

// SAFETY: this view intentionally does NOT render prompt / completion / messages
// content. Only metadata fields from LogEntry are shown. See requirements §2.4
// and CLAUDE.md "脱敏铁律".
const fields = computed(() => {
  const e = props.entry
  if (!e) return []
  return [
    { label: 'Request ID', value: e.request_id, mono: true },
    { label: '开始时间', value: formatDateTime(e.started_at) },
    { label: 'API Key ID', value: e.api_key_id, mono: true },
    { label: 'Model', value: e.model },
    { label: 'Provider', value: e.provider },
    { label: 'Status', value: String(e.status) },
    { label: 'Latency', value: `${e.latency_ms} ms` },
    { label: 'Prompt tokens', value: String(e.prompt_tokens) },
    { label: 'Completion tokens', value: String(e.completion_tokens) },
    { label: 'Cost', value: formatUsd(e.cost_micro, 6) },
    { label: 'Error code', value: e.error_code ?? '—' },
    { label: 'Streamed', value: e.streamed ? '是' : '否' },
  ]
})
</script>

<template>
  <a-drawer v-model:visible="visible" title="请求详情" :width="480" :footer="false">
    <a-alert type="normal" :show-icon="true" style="margin-bottom: 16px">
      出于脱敏要求，此处不展示 prompt / message 内容。
    </a-alert>

    <a-descriptions :column="1" bordered size="small" layout="inline-horizontal">
      <a-descriptions-item v-for="f in fields" :key="f.label" :label="f.label">
        <code v-if="f.mono">{{ f.value }}</code>
        <span v-else>{{ f.value }}</span>
      </a-descriptions-item>
    </a-descriptions>
  </a-drawer>
</template>

<style scoped>
code {
  font-family: var(--font-family-code, monospace);
  font-size: 12px;
  word-break: break-all;
}
</style>
