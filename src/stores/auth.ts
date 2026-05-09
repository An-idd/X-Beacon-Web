import { defineStore } from 'pinia'
import { ref } from 'vue'
import { clearStoredKey, getStoredKey, setStoredKey } from '@/api/client'

export const useAuthStore = defineStore('auth', () => {
  const key = ref<string | null>(getStoredKey())

  function login(newKey: string) {
    setStoredKey(newKey)
    key.value = newKey
  }

  function logout() {
    clearStoredKey()
    key.value = null
  }

  return { key, login, logout }
})
