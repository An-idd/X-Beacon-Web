<script setup lang="ts">
import { ref, computed } from 'vue'
import { refDebounced } from '@vueuse/core'
import { useQuery } from '@tanstack/vue-query'
import { listKeys } from '@/api/keys'
import KeysTable from '@/components/Keys/KeysTable.vue'
import CreateKeyModal from '@/components/Keys/CreateKeyModal.vue'

const PAGE_SIZE = 50

const search = ref('')
const debouncedSearch = refDebounced(search, 300)
const page = ref(1)
// Backend defaults to active-only; admin toggle surfaces revoked rows
// so the "已撤销" tag in the table is actually reachable.
const includeRevoked = ref(false)

const offset = computed(() => (page.value - 1) * PAGE_SIZE)

const keysQ = useQuery({
  queryKey: ['keys', { q: debouncedSearch, offset, includeRevoked }],
  queryFn: () =>
    listKeys({
      q: debouncedSearch.value || undefined,
      limit: PAGE_SIZE,
      offset: offset.value,
      include_revoked: includeRevoked.value,
    }),
  placeholderData: (prev) => prev,
})

const showCreate = ref(false)

function onSearchInput() {
  page.value = 1
}
</script>

<template>
  <div class="page">
    <div class="header">
      <h2>API Keys</h2>
      <a-space>
        <a-input-search
          v-model="search"
          placeholder="按 label 搜索"
          allow-clear
          style="width: 240px"
          @input="onSearchInput"
        />
        <a-checkbox v-model="includeRevoked">显示已撤销</a-checkbox>
        <a-button type="primary" @click="showCreate = true">新建 Key</a-button>
      </a-space>
    </div>

    <a-card>
      <KeysTable
        :items="keysQ.data.value?.items ?? []"
        :total="keysQ.data.value?.total ?? 0"
        :loading="keysQ.isPending.value || keysQ.isFetching.value"
        :page="page"
        :page-size="PAGE_SIZE"
        @update:page="page = $event"
      />
    </a-card>

    <CreateKeyModal v-model:visible="showCreate" />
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
