# X-BEACON WebUI 需求文档（v0.1）

> 本文档面向接手开发 WebUI 的 Claude / 工程师。读完应能直接开工，不需要再回头问"做什么"。
>
> 配套文件：[webui-CLAUDE.md](webui-CLAUDE.md)（编码规范 / 架构原则，部署到 `web/CLAUDE.md`）。

---

## 1. 项目背景

X-BEACON 是一个 LLM 推理网关（Go 编写，已完成 Phase 1-3，覆盖 provider 抽象 / 限流 / 重试 / 缓存 / 路由 / Prompt 优化）。当前所有运维操作走 CLI（`xbctl`）和直接编辑 YAML，没有图形界面。

WebUI 的目标受众是**网关运维 + 内部业务方**：
- 运维：发 / 撤销 API key、调整 pricing、查请求日志、看实时 QPS
- 业务方：查自己 key 的用量 / 成本 / 错误率

**非目标**：
- ❌ 终端用户（C 端）的 ChatBot UI —— 网关只暴露 OpenAI 兼容 API，前端 UI 由调用方自建
- ❌ 取代 Grafana —— 复杂图表、告警、长时段对比仍走 Grafana；WebUI 只提供"今天 / 本周"粒度的关键指标
- ❌ 跨集群多实例管理 —— v0.1 只对单个网关实例

---

## 2. v0.1 核心功能（MVP，必须）

### 2.1 登录

- 输入：API key（带 `admin:webui` scope，由 `xbctl keygen --scope admin:webui` 签发）
- 后端：复用现有 `auth` 中间件 + `RequireScope("admin","webui")`
- 前端：登录后把 key 存 `localStorage`（v0.1 简化；v0.2 换 session cookie）
- 错误：401 → 提示 "Key invalid or revoked"；403 → 提示 "Key lacks admin:webui scope"

### 2.2 Dashboard（首页）

四个数字卡 + 一个时序图。**统计窗口语义**：所有数字都是 `process_uptime` 累计值（自网关进程启动以来），**不是** 24h 滚动窗口——网关 v0.1 不内嵌 Prometheus query API（决策见 [phase.md](../X-Beacon/phase.md) Week 13 编号 176）。响应里的 `since` 字段告诉前端真实起点；UI 文案应显示 "since `<since 时间>`" 而不是误导性的 "今日"。

| 卡片 | 数据来源 | 单位 |
|------|---------|------|
| 累计请求数 | `requests_total`（自启动） | 整数 |
| 累计错误率 | `(errors_4xx + errors_5xx) / requests_total` | 百分比 |
| 累计成本 | `cost_micro_total / 1e6` | USD |
| P99 延迟（自启动） | `p99_latency_seconds`（来自 histogram buckets） | ms |

时序图：过去 1 小时的 QPS（按分钟聚合），分 success / error 两条线。**注意**：进程刚启动时大部分槽是空（success=error=0），前端用 `since` 字段判断有效起点，避免显示一条假数据线。

**数据获取**：调用新增的 `GET /admin/stats/summary` 端点（见 §5），WebUI 不直接 scrape `/metrics`。

### 2.3 API Keys 管理

页面两个区：

**Key 列表**（表格）：
- 列：ID（前 8 位）/ Label / Scopes / Created / Last Used / Status（active / revoked）
- 操作：单行 Revoke 按钮（带二次确认）
- 搜索：按 label 模糊匹配

**新建 Key**（按钮 → Modal）：
- 字段：Label（必填）/ Scopes（多选，options 来自后端枚举）
- 提交后：弹层显示一次性的明文 key（"Copy" 按钮 + 关闭后无法再看）+ 警告

**后端依赖**：`/admin/keys` 系列端点（见 §5，**v0.1 需新增**）。

### 2.4 Request Logs 查看

分页表格：
- 列：Time / API Key（前 8 位）/ Model / Provider / Status / Latency / Tokens (prompt+completion) / Cost
- 过滤：API Key（输入框 prefix match）/ Model（下拉）/ 时间范围（昨天 / 今天 / 自定义）/ Status（all / 4xx / 5xx）
- 分页：默认 50 条 / 页，offset 翻页（v0.1 不做 cursor）
- 点击行 → 详情抽屉（展示完整 request_id / error_code / 但**不展示 prompt 内容**——脱敏要求）

**后端依赖**：`/admin/logs` 端点（见 §5，**v0.1 需新增**）。

---

## 3. v0.2 扩展功能

### 3.1 Pricing 管理 ✅ 已交付

- 列表 + 编辑器（基于 `/admin/pricing` 的 4 个端点）
- UI：表格（model / currency / input $/1M / output $/1M / updated_at）+ "新增"按钮 → Modal
- 单位：UI 用 `$/1M tokens`，底层存 `*_per_1k`，前端在 [src/api/pricing.ts](src/api/pricing.ts) 的 `per1kToPerMillion` / `perMillionToPer1k` 转换
- 删除按钮带 `<a-popconfirm>` 二次确认

### 3.2 Cache 状态 ✅ 已交付

- 后端：`GET /admin/stats/cache` 返回 `{exact: {hits, writes, hit_rate}, semantic: {同 + threshold + similarity_buckets[]}}`
  - `hit_rate = hits / (hits + writes)`，无数据时返回 null（前端显示 "—" 不假装 0%）
  - `similarity_buckets` 是 cumulative 直方图，前端做差分 + 归一化得到迷你 bar chart
  - 5s 缓存层吸收 WebUI poll 频率
- 前端：[src/pages/Cache.vue](src/pages/Cache.vue)
  - 4 个数字卡：精确命中率 / 语义命中率 / 当前阈值 / 累计采样数
  - 一个直方图（cumulative → delta-bar 转换）
  - 阈值附近样本多 → 提示文案引导调阈值，链接到 `docs/runbook.md §2.1`

### 3.3 路由规则只读视图 ✅ 已交付

- 后端：`GET /admin/routing/rules` 返回 `{enabled, rules[]}`，每条带 `name / route_to / when / hits`
- 前端：[src/pages/Routing.vue](src/pages/Routing.vue) Arco Table 展示，`when` 渲染为人类可读 summary（"包含 [translate] · tokens ≤ 1000"），命中数走 prometheus counter `gateway_router_decision_total{rule}`
- 不做编辑（等 Phase 5+ 通用 config reload）；规则禁用时显示 a-alert 引导改 YAML

---

## 4. 明确不做（避免 scope creep）

- ❌ 实时流式日志 tail（Grafana Loki / 直接 tail 服务端日志即可）
- ❌ 多用户 / RBAC（v0.1 只有 admin 一种角色）
- ❌ 自助 signup / 忘记密码（admin 通过 CLI 签 key）
- ❌ 暗色模式切换（默认跟随系统即可，不做主题选择器）
- ❌ 国际化（v0.1 中文为主，英文 placeholder 可以保留）
- ❌ 移动端响应式（桌面 ≥ 1280px 即可，运维不在手机上操作）
- ❌ 在 UI 里看 / 编辑 prompt 内容（脱敏要求，runbook 里也明确禁止）
- ❌ 自建图表库 / 取消依赖 Grafana（WebUI 是补足，不是替代）

---

## 5. 后端 API 契约

### 5.1 已有（直接复用）

| Endpoint | Method | 说明 |
|---|---|---|
| `/admin/pricing` | GET | 列出所有定价 |
| `/admin/pricing/{model}` | GET / PUT / DELETE | 单条 CRUD |

均要求 `admin:pricing` scope。WebUI 应签 `admin:webui,admin:pricing` 两个 scope 的 key。

### 5.2 v0.1 新增（必须，需要后端工程师配合）

#### `GET /admin/stats/summary`

> Dashboard 数字卡的数据源。聚合在网关进程内（直接访问 Prometheus collector 的内部状态，避免 WebUI 自己 scrape `/metrics` 的解析麻烦）。

**Response**:
```json
{
  "window": "process_uptime",
  "since": "2026-04-29T08:00:00Z",
  "as_of": "2026-04-29T12:00:00Z",
  "requests_total": 12453,
  "errors_4xx": 23,
  "errors_5xx": 5,
  "cost_micro_total": 1245000,
  "p99_latency_seconds": 0.0021
}
```

⚠️ **Window 语义**：v0.1 是 `process_uptime`（自启动累计），不是 24h 滚动窗口。重启会归零。`since` 字段是真实数据起点，前端用它决定文案（"since 04-29 08:00" 而不是误导性的 "今日"）。长期 v0.2 才考虑接 Prometheus Query API 提供真 24h 窗口（决策见 [phase.md](../X-Beacon/phase.md) Week 13 编号 176）。

`top_models` 字段（v0.2 增量）是按请求数降序的 (provider, model) 前 10 行，含 `requests / prompt_tokens / completion_tokens / cost_micro`。空数组表示进程启动后还没看到流量。Dashboard 在 QPS 图下方渲染为表格。

#### `GET /admin/stats/timeseries?metric=qps&window=1h&step=1m`

**Response**:
```json
{
  "metric": "qps",
  "window": "1h",
  "step": "1m",
  "points": [
    {"t": "2026-04-29T11:00:00Z", "success": 42, "error": 1},
    ...
  ]
}
```

支持的 metric：`qps`（v0.1 只这一个；v0.2 加 `latency_p99`、`cost`）。

#### `GET /admin/keys?q=<label_prefix>&limit=50&offset=0`

**Response**:
```json
{
  "items": [
    {
      "id": "ak_01H...",
      "id_preview": "ak_01H2",
      "label": "team-frontend",
      "scopes": ["admin:webui"],
      "created_at": "2026-04-20T...",
      "last_used_at": "2026-04-29T...",
      "revoked_at": null
    }
  ],
  "total": 17
}
```

⚠️ **绝不返回 hash、绝不返回明文 key**。`id_preview` 用前 8 字符即可。

#### `POST /admin/keys`

**Request**:
```json
{ "label": "team-frontend", "scopes": ["admin:webui"] }
```

**Response**:
```json
{
  "id": "ak_01H...",
  "key": "sk-xb-...",   // 仅此次返回，后续查询永不返回
  "created_at": "..."
}
```

#### `POST /admin/keys/{id}/revoke`

**Response**: `{"id": "...", "revoked_at": "..."}`

幂等：已撤销的 key 重复调用返回 200 + 当前 `revoked_at`。

#### `GET /admin/logs?api_key=&model=&start=&end=&status=&limit=50&offset=0`

**Response**:
```json
{
  "items": [
    {
      "request_id": "req_...",
      "started_at": "...",
      "api_key_id": "ak_01H...",
      "api_key_id_preview": "ak_01H2",
      "model": "gpt-4o",
      "provider": "openai",
      "status": 200,
      "latency_ms": 1213,
      "prompt_tokens": 421,
      "completion_tokens": 152,
      "cost_micro": 5320,
      "error_code": null,
      "streamed": false
    }
  ],
  "total": 12453,
  "next_offset": 50
}
```

⚠️ **绝不返回 messages / prompt 内容**。这是脱敏铁律（CLAUDE.md L188）。

所有 v0.1 新增端点要求 `admin:webui` scope。响应统一带 `Content-Type: application/json`，错误用现有 OpenAI 风格 envelope。

### 5.3 v0.2 增量端点（持续交付）

- `GET /admin/stats/cache` — cache hit rate 汇总 ✅
- `GET /admin/routing/rules` — 当前生效路由规则 + 命中次数 ✅
- `GET /admin/me` — 当前 Principal 信息（id / id_preview / label / 扁平 scopes）✅
  - 仅需 Auth，不需要额外 scope（任何已认证 key 都可以查自己）
  - WebUI header 显示 `label`（替代之前的 key 截断字符串），tooltip 显示 `id_preview`
- `GET /admin/audit?start=&end=&actor_id=&action=&target_type=&limit=&offset=` — 审计日志查询 ✅
  - 30d 窗口上限（vs `/admin/logs` 的 7d，因审计量低）
  - 响应 `{object: "list", items: [{id, occurred_at, actor_id, actor_label, action, target_type, target_id, metadata, request_id}], total, next_offset}`
  - `metadata` 是 JSON object，前端按 key/value 展开预览
  - 后端：`internal/audit` 包，`Recorder` 接口 + `Postgres` impl + `Nop` fallback；admin_keys / admin_pricing 在 mutation 后同步 record（成功才写）
  - 新表：[migration 000004](../X-Beacon/internal/storage/migrations/000004_create_admin_audit_logs.up.sql)
  - 前端 `/audit` 页：actor / action / target / 时间范围过滤；metadata 列预览 key:value 串
- `GET /admin/ratelimit/rules` — 限流规则只读视图 ✅
  - 响应 `{enabled, rules: [{name, algorithm, rate?/window?/limit?, key_by[], rejects}]}`
  - `algorithm` ∈ `memory_bucket | redis_window`，对应字段 zero/empty 时省略，前端按 algorithm 渲染 summary
  - `rejects` 来自 `gateway_ratelimit_rejected_total{rule}`
  - 前端 `/ratelimit` 页 Arco Table，作用维度列展示 KeyBy（"全局" / "api_key" / "api_key × model"）
- `GET /admin/providers` — Provider 目录 ✅
  - 响应 `{providers: [{name, models[], breaker_state, failovers_from, failovers_to}]}`
  - `breaker_state` ∈ `closed | half_open | open | unknown`（unknown = 还未发生过状态转换）
  - 联接 registry + `gateway_breaker_state{provider}` gauge + `gateway_router_failover_total{from,to}`
  - 前端 `/providers` 页 Arco Table，"接管" 列长期 0 提示备份链路未验证

---

## 6. 技术栈

| 层 | 选型 | 理由 |
|---|---|---|
| 构建工具 | Vite 5+ | 快、配置少；不需要 Nuxt 的 SSR |
| 框架 | Vue 3 + TypeScript（strict） | 内部 admin 场景下交付快，模板 + script setup 心智模型简单 |
| 路由 | Vue Router 4 | 标准选择 |
| 数据获取 | `@tanstack/vue-query` v5 | 缓存 + revalidation；不要手撸 fetch composable |
| 状态管理 | Pinia（按需） | 仅放跨页 UI 状态（如登录态）；服务端状态走 Vue Query，**不**塞 Pinia |
| UI 组件库 | **Arco Design Vue** | admin 场景的舒适区：Table / DatePicker / Form / Modal / Popconfirm 全套开箱 |
| 样式 | Arco token + scoped CSS | Arco 自带主题系统；不混引 Tailwind（与 Arco 重叠并冲突） |
| 表单 | `<a-form>` + 内置校验（必要时配 zod） | Arco Form 校验已够；zod 仅用于跨字段校验 / 与 API type 共享 |
| 图表 | 自由选择（推荐 hand-rolled SVG / `@arco-design/charts` 任一） | v0.1 实测 hand-rolled SVG 体积更小（~3KB vs G2Plot 的 ~150KB），admin dashboard 图形需求简单（折线图为主），不强制 G2Plot；如未来加复杂图表（散点/热力图/桑基图）再切换 |
| HTTP | 原生 `fetch` + `src/api/client.ts` 薄封装 | 不引入 axios |
| 工具 | `@vueuse/core`（按需） | 常用 composable 不重复造轮子（useDebounce / useStorage 等） |
| 测试 | Vitest + Vue Test Utils | 单元 / 组件测试 |

**禁用 / 避免**：
- ❌ Nuxt / SSR / Edge runtime（admin 内部工具，部署成本翻倍）
- ❌ Tailwind CSS（与 Arco 双套样式系统冲突，体积也虚增）
- ❌ Element Plus / Naive UI / Ant Design Vue（**只能选一套** UI kit，避免风格混搭）
- ❌ Vuex（Pinia 是官方继任者）
- ❌ axios / ky（fetch 够了，少一个依赖）
- ❌ moment / dayjs（用 `Intl.DateTimeFormat` + 几行 utility）
- ❌ lodash（按需复制单函数即可）
- ❌ Options API（**统一 `<script setup>` + Composition API**，避免风格分裂）

---

## 7. 部署形态

**v0.1**：静态文件，与网关分开部署。

```
nginx (or any static host)
  └── /          → web/dist (build artifact)
gateway (Go)
  └── :8080/admin/*  ← WebUI 通过 CORS 调用
```

**CORS**：网关需要在 `/admin/*` 上加 CORS 中间件，allow origin 从 config.yaml 读：

```yaml
server:
  admin_cors_origins:
    - https://x-beacon-admin.internal.example.com
```

dev 环境用 Vite 的 `server.proxy` 把 `/admin/*` 代理到 `localhost:8080`，绕开 CORS。

**v0.2**：考虑把 build artifact 嵌入网关二进制（`//go:embed web/dist`）+ 同源访问，省掉 CORS 复杂度。但要确认 binary size 增长可接受（< 5MB build artifact 是底线）。

---

## 8. 验收标准

### v0.1（MVP）

- [ ] 登录 → Dashboard 看到今日数字卡 + 1h QPS 图
- [ ] 在 API Keys 页签发新 key，复制走 → 用新 key 登录成功
- [ ] Revoke 旧 key → 再用旧 key 登录应该 401
- [ ] Request Logs 按 model / api_key / 时间过滤都生效
- [ ] 详情抽屉**不**显示任何 prompt / message 内容（人工 review）
- [ ] 任何一个 admin 端点 401 / 403 时，UI 显示明确的错误，不静默
- [ ] 浏览器 console 0 报错（生产 build 验证）
- [ ] Lighthouse 评分 ≥ 85（performance + accessibility）

### v0.2

- [x] Pricing 表格 + 编辑器联通
- [x] Cache 面板显示三个数字 + 一个直方图
- [x] 路由规则只读视图含每条命中次数

---

## 9. 风险与缓解

| 风险 | 缓解 |
|------|-----|
| Admin key 泄露（localStorage 不安全） | v0.1 文档警示 + 短 TTL；v0.2 改 httpOnly cookie + CSRF |
| `/admin/logs` 大查询拖垮 DB | 后端强制 `limit ≤ 200` + 必须有 `started_at` 范围（最长 7d） |
| WebUI 误删生产 pricing | 删除按钮二次确认 + audit log（v0.2） |
| build artifact 过大 | 监控 `dist/` 总大小，> 1MB 报警审视依赖 |
| Prometheus 内部状态在 stats endpoint 里实现错 | 用 `prometheus.Gather()` 解析自己注册的 collector，不重复实现累加；写充分单测 |

---

## 10. 启动顺序建议

> 给接手的 Claude / 工程师的开工 checklist。

1. **读这份需求文档全文**（你正在做了）
2. 读 [webui-CLAUDE.md](webui-CLAUDE.md) 配套规范
3. 跑通本地网关：`make docker-up && make dev`，用 `xbctl keygen --scope admin:webui` 签一个 key
4. 在 `web/` 下 `npm create vite@latest . -- --template vue-ts`
5. 先做 §2.1 登录 + §2.2 Dashboard（端到端打通比平铺所有页面更重要）
6. 与后端工程师对齐 §5.2 的 6 个新端点契约（请求 / 响应字段先冻住再写）
7. 按 §2.3 → §2.4 顺序补功能页
8. 验收按 §8 走

**反模式**：不要先把 4 个页面骨架都搭好再填数据；不要先写 design system / theme 再写功能；不要为 v0.2 留接口（YAGNI）。
