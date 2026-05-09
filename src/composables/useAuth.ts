import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

export function useAuth() {
  const store = useAuthStore()
  const { key } = storeToRefs(store)
  const router = useRouter()

  async function logout() {
    store.logout()
    await router.push({ name: 'login' })
  }

  return {
    key,
    isAuthenticated: () => !!store.key,
    login: store.login,
    logout,
  }
}
