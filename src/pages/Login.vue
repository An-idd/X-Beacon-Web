<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Message } from '@arco-design/web-vue'
import { useAuth } from '@/composables/useAuth'
import { getSummary } from '@/api/stats'
import { ApiError } from '@/lib/errors'

const router = useRouter()
const route = useRoute()
const { login } = useAuth()

const form = ref({ key: '' })
const loading = ref(false)
const errorText = ref('')

const rules = {
  key: [{ required: true, message: '请输入 API Key' }],
}

async function onSubmit() {
  if (!form.value.key.trim()) return
  loading.value = true
  errorText.value = ''
  try {
    await getSummary({ authOverride: form.value.key.trim() })
    login(form.value.key.trim())
    Message.success('登录成功')
    const redirect = (route.query.redirect as string) || '/dashboard'
    await router.push(redirect)
  } catch (e) {
    if (e instanceof ApiError) {
      if (e.status === 401) errorText.value = 'Key invalid or revoked'
      else if (e.status === 403) errorText.value = 'Key lacks admin:webui scope'
      else errorText.value = e.message || `登录失败 (${e.status})`
    } else {
      errorText.value = '网络错误，请检查网关是否在线'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-card">
      <h1 class="title">X-BEACON</h1>
      <p class="subtitle">网关运维控制台</p>

      <a-form :model="form" :rules="rules" layout="vertical" @submit="onSubmit">
        <a-form-item field="key" label="Admin API Key">
          <a-input-password
            v-model="form.key"
            placeholder="sk-xb-..."
            :disabled="loading"
            allow-clear
            @keyup.enter="onSubmit"
          />
        </a-form-item>

        <a-alert v-if="errorText" type="error" :show-icon="true" style="margin-bottom: 12px">
          {{ errorText }}
        </a-alert>

        <a-button type="primary" long :loading="loading" @click="onSubmit">
          登录
        </a-button>
      </a-form>

      <p class="hint">
        通过 <code>xbctl keygen --scope admin:webui</code> 签发的 key 可登录。
      </p>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-fill-2);
}
.login-card {
  width: 380px;
  padding: 32px;
  background: var(--color-bg-1);
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}
.title {
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 4px;
  color: var(--color-text-1);
}
.subtitle {
  font-size: 13px;
  color: var(--color-text-3);
  margin: 0 0 24px;
}
.hint {
  margin-top: 16px;
  font-size: 12px;
  color: var(--color-text-3);
  line-height: 1.6;
}
.hint code {
  background: var(--color-fill-2);
  padding: 1px 4px;
  border-radius: 2px;
}
</style>
