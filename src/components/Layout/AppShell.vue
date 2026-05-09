<script setup lang="ts">
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { useQuery } from '@tanstack/vue-query'
import NavMenu from './NavMenu.vue'
import { useAuth } from '@/composables/useAuth'
import { getMe } from '@/api/me'

const { key, logout } = useAuth()

// /admin/me is cheap (no DB roundtrip — auth middleware loaded the
// principal already). 5-min stale time means navigation between
// pages doesn't trigger a refetch storm.
const meQ = useQuery({
  queryKey: ['me'],
  queryFn: getMe,
  staleTime: 5 * 60_000,
  enabled: computed(() => !!key.value),
})

// Prefer the human label from /admin/me; fall back to key prefix
// during the initial fetch or if /admin/me 401s for any reason
// (revoked key — which logout handler will catch on the next call).
const headerLabel = computed(() => {
  if (meQ.data.value?.label) return meQ.data.value.label
  const k = key.value
  if (!k) return ''
  return k.length > 12 ? `${k.slice(0, 8)}…${k.slice(-4)}` : k
})

const headerHint = computed(() => {
  const idp = meQ.data.value?.id_preview
  return idp ? `id: ${idp}` : ''
})
</script>

<template>
  <a-layout class="shell">
    <a-layout-sider :width="200" class="sider">
      <div class="brand">X-BEACON</div>
      <NavMenu />
    </a-layout-sider>

    <a-layout>
      <a-layout-header class="header">
        <div class="header-spacer" />
        <a-space>
          <a-tooltip v-if="headerHint" :content="headerHint">
            <a-tag color="arcoblue">{{ headerLabel }}</a-tag>
          </a-tooltip>
          <a-tag v-else color="arcoblue">{{ headerLabel }}</a-tag>
          <a-button size="small" @click="logout">退出</a-button>
        </a-space>
      </a-layout-header>

      <a-layout-content class="content">
        <RouterView />
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<style scoped>
.shell {
  min-height: 100vh;
}
.sider {
  background: var(--color-bg-2);
  border-right: 1px solid var(--color-border-2);
}
.brand {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-1);
  border-bottom: 1px solid var(--color-border-2);
}
.header {
  background: var(--color-bg-1);
  border-bottom: 1px solid var(--color-border-2);
  display: flex;
  align-items: center;
  padding: 0 20px;
  height: 56px;
}
.header-spacer {
  flex: 1;
}
.content {
  padding: 20px;
  background: var(--color-fill-2);
}
</style>
