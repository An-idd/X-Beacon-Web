<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const router = useRouter()
const route = useRoute()

const items = [
  { key: 'dashboard', label: '概览', path: '/dashboard' },
  { key: 'keys', label: 'API Keys', path: '/keys' },
  { key: 'logs', label: '请求日志', path: '/logs' },
  { key: 'audit', label: '审计日志', path: '/audit' },
  { key: 'providers', label: 'Provider 目录', path: '/providers' },
  { key: 'routing', label: '智能路由', path: '/routing' },
  { key: 'ratelimit', label: '限流规则', path: '/ratelimit' },
  { key: 'cache', label: '缓存状态', path: '/cache' },
  { key: 'pricing', label: '定价管理', path: '/pricing' },
]

const selected = computed<string[]>(() => [String(route.name ?? 'dashboard')])

function onSelect(key: string) {
  const item = items.find((i) => i.key === key)
  if (item) router.push(item.path)
}
</script>

<template>
  <a-menu :selected-keys="selected" @menu-item-click="onSelect">
    <a-menu-item v-for="item in items" :key="item.key">
      {{ item.label }}
    </a-menu-item>
  </a-menu>
</template>
