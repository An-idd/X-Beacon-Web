# X-BEACON WebUI TODO

> 基于 [webui-requirements.md](webui-requirements.md) 的开发任务清单。按阶段顺序推进，端到端打通优先于平铺骨架。

---

## 阶段 0：项目初始化

- [ ] 0.1 `npm create vite@latest . -- --template vue-ts`，安装依赖
  - 必装：`vue-router@4` `pinia` `@tanstack/vue-query@5` `@arco-design/web-vue` `@arco-design/charts` `@vueuse/core`
  - dev：`unplugin-vue-components` `vue-tsc` `vitest` `@vue/test-utils`
- [ ] 0.2 配置 [vite.config.ts](vite.config.ts)：ArcoResolver 按需引入 + `/admin` 代理到 `localhost:8080`
- [ ] 0.3 搭目录骨架（`api/` `pages/` `components/` `composables/` `stores/` `lib/` `router/`）
- [ ] 0.4 `tsconfig.json` 开 `strict: true`
- [ ] 0.5 [src/main.ts](src/main.ts) 挂 Pinia / Router / VueQuery / Arco
- [ ] 0.6 写 [src/api/client.ts](src/api/client.ts)：fetch 封装 + `Authorization` 注入 + OpenAI envelope 解析 + `ApiError` + 401 跳登录
- [ ] 0.7 配 QueryClient 默认 `onError`（401/403/5xx 统一 toast）

---

## 阶段 1：登录 + Dashboard（§2.1 + §2.2）

- [ ] 1.1 [stores/auth.ts](src/stores/auth.ts) + [composables/useAuth.ts](src/composables/useAuth.ts)：localStorage `xb-webui-key` 读写
- [ ] 1.2 [router/index.ts](src/router/index.ts)：路由表 + 未登录守卫
- [ ] 1.3 [pages/Login.vue](src/pages/Login.vue)：`<a-form>` 输入 key，调 `/admin/stats/summary` 验活；401/403 文案区分
- [ ] 1.4 [components/Layout/AppShell.vue](src/components/Layout/AppShell.vue) + [NavMenu.vue](src/components/Layout/NavMenu.vue)：Arco `<a-layout>` 侧栏 + 顶栏（含登出）
- [ ] 1.5 [api/stats.ts](src/api/stats.ts)：`getSummary()` / `getTimeseries()` + 响应类型
- [ ] 1.6 [pages/Dashboard.vue](src/pages/Dashboard.vue)：4 张 `<a-statistic>`（请求数 / 错误率 / 成本 / P99）
- [ ] 1.7 [components/Charts/QPSChart.vue](src/components/Charts/QPSChart.vue)：`@arco-design/charts` Line，success / error 双线，按分钟聚合

**里程碑**：登录 → Dashboard 数字与图表全部由真实接口驱动。

---

## 阶段 2：API Keys 管理（§2.3）

- [ ] 2.1 [api/keys.ts](src/api/keys.ts)：`listKeys` / `createKey` / `revokeKey` + 类型
- [ ] 2.2 [components/Keys/KeysTable.vue](src/components/Keys/KeysTable.vue)：`<a-table>`（ID / Label / Scopes / Created / Last Used / Status）
- [ ] 2.3 Label 搜索框（`@vueuse/core` 的 `useDebounce`，300ms）
- [ ] 2.4 Revoke 操作：`<a-popconfirm>` 二次确认 + `useMutation` + invalidate
- [ ] 2.5 [components/Keys/CreateKeyModal.vue](src/components/Keys/CreateKeyModal.vue)：Label 必填、Scopes 多选
- [ ] 2.6 创建成功后弹层显示**一次性明文 key**：Copy 按钮 + 警告文案 + 关闭后不可再看
- [ ] 2.7 [pages/Keys.vue](src/pages/Keys.vue) 组装

---

## 阶段 3：Request Logs（§2.4）

- [ ] 3.1 [api/logs.ts](src/api/logs.ts)：`listLogs(filters)`，参数 `api_key` / `model` / `start` / `end` / `status` / `limit` / `offset`
- [ ] 3.2 [pages/Logs.vue](src/pages/Logs.vue)：`<a-table>` + 分页（默认 50/页，offset 翻页）
- [ ] 3.3 过滤栏：API Key 输入框、Model `<a-select>`、`<a-range-picker>`（昨天 / 今天 / 自定义快捷）、Status（all / 4xx / 5xx）
- [ ] 3.4 行点击 → `<a-drawer>` 详情：request_id / error_code / latency / tokens / cost
- [ ] 3.5 ⚠️ 详情抽屉**严禁渲染 prompt / message 字段**（脱敏铁律，提交前人工 review）

---

## 阶段 4：收尾与验收

- [ ] 4.1 [lib/format.ts](src/lib/format.ts)：`Intl.DateTimeFormat` 时间格式化 / micro-USD → USD / bytes
- [ ] 4.2 [lib/errors.ts](src/lib/errors.ts)：`ApiError` 解析复用
- [ ] 4.3 关键 Vitest 用例
  - Login 401 / 403 文案
  - CreateKeyModal 明文 key 仅显示一次
  - Logs 过滤参数拼装正确
  - Logs 详情抽屉不含 prompt 字段
- [ ] 4.4 `npm run typecheck` 0 错
- [ ] 4.5 `npm run lint` 0 错
- [ ] 4.6 `npm run test` 全绿
- [ ] 4.7 `npm run build` 成功，`dist/` ≤ 1.2MB（gzip ≤ 400KB）
- [ ] 4.8 浏览器 console 0 红字
- [ ] 4.9 Lighthouse performance + accessibility ≥ 85

---

## v0.1 验收 checklist（§8）

- [ ] 登录 → Dashboard 看到今日数字卡 + 1h QPS 图
- [ ] 签发新 key，复制走 → 用新 key 登录成功
- [ ] Revoke 旧 key → 旧 key 再登录返回 401
- [ ] Logs 按 model / api_key / 时间过滤都生效
- [ ] 详情抽屉不显示任何 prompt / message 内容
- [ ] 任何 admin 端点 401/403 时 UI 显示明确错误，不静默
- [ ] 浏览器 console 0 报错
- [ ] Lighthouse ≥ 85

---

## v0.2 Backlog（不进 v0.1）

- [ ] Pricing 管理（§3.1，复用现有 4 个端点）
- [ ] Cache 状态面板（§3.2，依赖 `GET /admin/stats/cache`）
- [ ] 路由规则只读视图（§3.3，依赖 `GET /admin/routing/rules`）
- [ ] localStorage → httpOnly cookie + CSRF
- [ ] 删除操作 audit log

---

## 阻塞 / 外部依赖

- ⚠️ §5.2 六个后端新端点必须先冻契约：
  - `GET /admin/stats/summary`
  - `GET /admin/stats/timeseries`
  - `GET /admin/keys`
  - `POST /admin/keys`
  - `POST /admin/keys/{id}/revoke`
  - `GET /admin/logs`
- ⚠️ 网关 `/admin/*` 需配 CORS 中间件（dev 走 Vite proxy 绕开）
- 需向后端要一个 `admin:webui,admin:pricing` scope 的 dev key
