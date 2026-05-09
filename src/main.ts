import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { VueQueryPlugin, QueryClient } from '@tanstack/vue-query'
import { Message } from '@arco-design/web-vue'

import App from './App.vue'
import { router } from './router'
import { ApiError } from './lib/errors'
import { clearStoredKey } from './api/client'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
        return failureCount < 2
      },
    },
  },
  queryCache: undefined,
})

queryClient.getQueryCache().config.onError = (error) => handleApiError(error)
queryClient.getMutationCache().config.onError = (error) => handleApiError(error)

function handleApiError(error: unknown) {
  if (!(error instanceof ApiError)) {
    Message.error('未知错误，请查看控制台')
    console.error(error)
    return
  }
  if (error.isAuth) {
    clearStoredKey()
    Message.warning('登录已失效，请重新登录')
    if (router.currentRoute.value.name !== 'login') {
      router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
    }
    return
  }
  if (error.isForbidden) {
    Message.warning('权限不足')
    return
  }
  if (error.isServer) {
    Message.error(error.message || '服务端错误')
    console.error(error)
    return
  }
  Message.error(error.message)
}

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(VueQueryPlugin, { queryClient })
app.mount('#app')
