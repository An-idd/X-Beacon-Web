import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { getStoredKey } from '@/api/client'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/Login.vue'),
    meta: { public: true },
  },
  {
    path: '/',
    component: () => import('@/components/Layout/AppShell.vue'),
    children: [
      { path: '', redirect: '/dashboard' },
      { path: 'dashboard', name: 'dashboard', component: () => import('@/pages/Dashboard.vue') },
      { path: 'keys', name: 'keys', component: () => import('@/pages/Keys.vue') },
      { path: 'logs', name: 'logs', component: () => import('@/pages/Logs.vue') },
      { path: 'pricing', name: 'pricing', component: () => import('@/pages/Pricing.vue') },
      { path: 'routing', name: 'routing', component: () => import('@/pages/Routing.vue') },
      { path: 'cache', name: 'cache', component: () => import('@/pages/Cache.vue') },
      { path: 'providers', name: 'providers', component: () => import('@/pages/Providers.vue') },
      { path: 'ratelimit', name: 'ratelimit', component: () => import('@/pages/Ratelimit.vue') },
      { path: 'audit', name: 'audit', component: () => import('@/pages/Audit.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  if (to.meta.public) return true
  if (!getStoredKey()) return { name: 'login', query: { redirect: to.fullPath } }
  return true
})
