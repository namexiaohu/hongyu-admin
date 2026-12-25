# hongyu-admin 开发与测试约定

本文件是 `hongyu-admin` 的本地工作约定。测试矩阵与逐模块覆盖率见 [`TEST_MATRIX.md`](./TEST_MATRIX.md)。

## 1. 框架与车道

- **单元 / 集成测试**：Vitest 5 + `@vitest/coverage-v8`，配置见 `vitest.config.mts`。
- **浏览器 E2E**：Playwright（独立于 Vitest 车道；本轮暂未落地用例与配置）。
- 三条 Vitest 车道职责分明：

| 车道 | 环境 | 文件匹配 | 用途 |
|---|---|---|---|
| `unit-node` | node | `src/**/tests/**/*.spec.ts`（排除 `.client.` / `.api.`） | 服务端纯函数、领域逻辑、schema 校验 |
| `unit-client` | jsdom | `src/**/tests/**/*.client.spec.tsx` / `.client.spec.ts` | 浏览器侧组件、DOM 与 localStorage |
| `api` | node | `src/**/tests/**/*.api.spec.ts` | 进程内 HTTP 集成（supertest 打 `createApp(deps)`） |

## 2. 用例跟代码走（邻接原则）

- 测试文件放在被测源码的**邻接 `tests/` 目录**，如 `src/lib/tests/foo.spec.ts`、`src/components/admin/tests/foo.client.spec.tsx`、`src/server/http/tests/app.api.spec.ts`、`scripts/**/*.spec.ts`。
- 命名按场景选用：

| 后缀 | 含义 |
|---|---|
| `*.spec.ts` | 单元 / 集成（node） |
| `*.client.spec.tsx` / `*.client.spec.ts` | 浏览器侧（jsdom） |
| `*.host.spec.ts` | 服务端 / Host 侧（存在双端入口时） |
| `*.api.spec.ts` | 进程内 HTTP 集成 |
| `*.expected.e2e.ts` | 无密钥组装预期（CLI / 进程输出） |
| `*.e2e.ts` | 真实依赖 / 进程级 e2e（无密钥自跳过） |

- **改行为必须同变更改测**：任何业务逻辑改动，同一变更内同步更新邻接用例；缺陷修复先补一条能复现失败的用例，再修实现。
- **新增模块 / 包 / 入口必须同步建邻接 `tests/`**，至少包含 1 个真实入口测试，并同步登记到 `TEST_MATRIX.md`；未登记视为缺失。

## 3. 分层执行与本地最小证据

- **本地只跑与 diff 相关的 focused 用例**，禁止默认全仓测试。典型选法：
  - 改 `src/lib/multilingual-name.ts` → `pnpm exec vitest run src/lib/tests/multilingual-name.spec.ts`
  - 改 `src/components/admin/*` → `pnpm exec vitest run src/components/admin/tests`
  - 改 `src/server/http/*` 或相关 Route Handler → `pnpm exec vitest run --project api`
  - 需要看覆盖率时加上 `--coverage`（会按矩阵阈值校验）
- 覆盖率与全量矩阵交给 CI（本轮未启用 CI）。
- 用户/模型可见变更另补 snapshot 或 Playwright 关键路径（本轮 Playwright 暂缓）。

### 推送前选最小相关检查清单

1. 按改动文件定位邻接测试：`pnpm exec vitest run <与 diff 对应的测试路径>`。
2. 跨车道改动（如同时改 lib 与组件）：按车道分别选路径，不跑无关用例。
3. 涉及 API / Route Handler：追加 `pnpm exec vitest run --project api <对应 *.api.spec.ts>`。
4. 改动新增模块或入口：确认邻接 `tests/` 已建且 `TEST_MATRIX.md` 已登记。
5. 静态检查：`pnpm lint` / `pnpm typecheck`（或 `pnpm check`）。
6. 仅在确有必要时运行 `pnpm test:coverage` 核对矩阵阈值；**不要把它当作日常推送前默认动作**。

## 4. 少 mock、测真入口

- 只 mock 贵 / 不稳边界（数据库、外部 HTTP、R2、Stripe、SMTP、LLM），业务纯函数与装配逻辑一律跑真实实现。
- 交付路径优先用真实组合或构建产物冒烟；不要把实现替换成测试专用假逻辑。
- HTTP 集成：`src/server/http/app.ts` 导出 `createApp(deps)`，`src/server/http/server.ts` 只负责 `listen`；生产 Route Handler 与测试共用 `src/server/http/handlers.ts` 的 handler 工厂，确保测的是同一入口。
- 测试用 `supertest(createApp(deps))` 进程内打请求，**不监听固定端口**；DB / 存储 / 站点语言依赖通过 `deps` 注入，使用隔离实例（文件型用临时目录，服务型用独立测试库 / schema）。

## 5. 覆盖率与 CI 卡点规范

- 覆盖率按**模块矩阵分层卡阈值**：矩阵内入选模块的语句 / 分支 / 函数 / 行覆盖率均要求 **≥90%**（当前在 `vitest.config.mts` 中统一配置 90% 阈值）。
- 全仓覆盖率只作趋势参考，不作为一刀切门禁。
- 未来 CI 应卡住以下情况（本轮暂不实现 CI / hook / precommit）：
  1. 新增模块 / 入口没有邻接 `tests/`；
  2. `TEST_MATRIX.md` 缺项或矩阵内模块覆盖率低于 90%；
  3. 任一模块覆盖率较基线下降；
  4. 模块矩阵缺项（新增文件未归类到「已覆盖 / 豁免」之一）。
- 本地 hook 只做 `lint` / `typecheck`，**不跑全量测试**。

## 6. Next.js 适配说明

本项目是 Next.js 16 App Router，没有 Express 风格的 `app.ts` / `server.ts` 启动分层。因此 HTTP 集成入口按如下方式落地：

- `src/server/http/handlers.ts`：可注入依赖的 handler 工厂；`src/app/api/front/insights/board-counts/route.ts` 与 `src/app/api/openapi/route.ts` 直接复用。
- `src/server/http/app.ts`：`createApp(deps)` 将 Node `IncomingMessage` 转为 `NextRequest`，调用同一 handler 工厂并写回 `ServerResponse`。
- `src/server/http/server.ts`：仅 `createServer(createApp()).listen(...)`，用于独立进程启动；Next 主服务仍由 `next start` 提供。
- 新增需要 HTTP 集成测试的 Route Handler 时，先把它抽成 `handlers.ts` 中的工厂并注入依赖，再在 `createApp(deps)` 注册对应路由与邻接 `*.api.spec.ts`。

## 7. 跨应用范围与车道边界

**「不做 Playwright E2E」不等于「纯 web 应用不用做单测」。** 浏览器 E2E 是独立车道，只覆盖真实浏览器/进程级关键路径；`unit-node` 与 `unit-client`（jsdom）两条 Vitest 车道测的是纯函数、数据变换与组件渲染，不依赖 Playwright，也不依赖监听端口。关掉 E2E 只损失「整站关键路径」这层验证，单测依然可做且应该做。

本轮范围仅 `hongyu-admin`；`hongyu-web` 与 `hongyu-course` 未安装 Vitest、无 `test` 脚本，已在 `TEST_MATRIX.md` 豁免清单按应用登记，不计入本仓库覆盖率矩阵。这不代表它们豁免测试义务，只是当前批次未纳入。

后续给这两个应用接入单测时，沿用同一套约定，无需 Playwright：

1. 安装 `vitest` + `@vitest/coverage-v8` + `jsdom`（组件渲染断言再补 `@testing-library/react`），配置 `vitest.config.mts` 的 `unit-node` / `unit-client` 两条车道。
2. 测试放邻接 `tests/`，命名沿用 `*.spec.ts` / `*.client.spec.tsx`；改行为同变更改测。
3. 优先覆盖与 E2E 无关、回归风险高的纯逻辑，例如：
   - `hongyu-web`：`article-toc.ts` 的 `prepareArticleBody`、`hero-background-fit.ts`、`stats-bar-layout.ts`、`format-multiline-title.ts`、`center-region-labels.ts`、`company-display.ts`、`storefront-*-api.ts` 的参数组装与响应归一化。
   - `hongyu-course`：`academy-watch-progress.ts` 的 `resolveWatchProgress`、`format-lesson-duration.ts`、`format-file-size.ts`、`parse-page.ts`、`display-name.ts` / `user-initial.ts`、`academy-progress-api.ts`。
4. 按模块分层卡 ≥90% 阈值并登记矩阵；全仓覆盖率仅作趋势。E2E 暂缓期间，用户/模型可见的关键渲染变更用 Vitest snapshot 或 SSR 输出断言做最小替补。
