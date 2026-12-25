# hongyu-admin 测试矩阵

> 按模块登记邻接测试、覆盖率与缺口/豁免。规则见 [`AGENTS.md`](./AGENTS.md)。
> 覆盖率数据来自 `pnpm exec vitest run --coverage`（Vitest 5 + v8，三车道合并）。
> 矩阵内入选模块的语句 / 分支 / 函数 / 行覆盖率阈值均为 **≥90%**；全仓覆盖率仅作趋势。

## 总览

- 测试文件：**26 个**（`unit-node` 22 / `unit-client` 3 / `api` 1）
- 测试用例：**402 个**
- 入选模块整体：**Stmts 99.54% · Branch 97.36% · Funcs 100% · Lines 99.82%**
- 最低单项指标：分支 93.1%（`editorial-boards.ts`），行 97.87%（`admin-list-query.ts`），全部达标

## 已覆盖模块（矩阵内）

| 模块（源码） | 邻接 tests | 车道 | 用例 | Stmts | Branch | Funcs | Lines | 缺口 / 备注 |
|---|---|---|---:|---:|---:|---:|---:|---|
| `src/lib/multilingual-name.ts` | `src/lib/tests/multilingual-name.spec.ts` | unit-node | 51 | 98.38 | 97.95 | 100 | 100 | 核心多语言解析，含语言族归并与去重；标签主名优先默认语言翻译名 |
| `src/lib/pick-translation-for-display.ts` | `src/lib/tests/pick-translation-for-display.spec.ts` | unit-node | 20 | 100 | 94.8 | 100 | 100 | 剩余分支为 `createdAt` 非法日期比较的边界组合 |
| `src/lib/admin-default-locale-save.ts` | `src/lib/tests/admin-default-locale-save.spec.ts` | unit-node | 8 | 100 | 100 | 100 | 100 | — |
| `src/lib/locale-draft-persistence.ts` | `src/lib/tests/locale-draft-persistence.spec.ts` | unit-node | 4 | 100 | 100 | 100 | 100 | — |
| `src/lib/admin-navigation.ts` | `src/lib/tests/admin-navigation.spec.ts` | unit-node | 18 | 100 | 100 | 100 | 100 | 含「资讯管理」改名与菜单唯一性契约 |
| `src/lib/admin-list-query.ts` | `src/lib/tests/admin-list-query.spec.ts` + `admin-list-query.client.spec.ts` | unit-node + unit-client | 50 + 5 | 98.14 | 100 | 100 | 97.87 | SSR 与浏览器 localStorage 双车道覆盖 |
| `src/lib/front-cors.ts` | `src/lib/tests/front-cors.spec.ts` | unit-node | 4 | 100 | 100 | 100 | 100 | — |
| `src/lib/front-request-locale.ts` | `src/lib/tests/front-request-locale.spec.ts` | unit-node | 7 | 100 | 100 | 100 | 100 | 仅注入 DB 边界 `getDefaultSiteLanguageCode` |
| `src/lib/website-config.ts` | `src/lib/tests/website-config.spec.ts` | unit-node | 45 | 100 | 97.14 | 100 | 100 | 剩余为防御性可选链 nullish 分支 |
| `src/lib/slug.ts` | `src/lib/tests/slug.spec.ts` | unit-node | 23 | 100 | 100 | 100 | 100 | 真实 `pinyin-pro` 拼音转写 |
| `src/lib/currency-exchange.ts` | `src/lib/tests/currency-exchange.spec.ts` | unit-node | 14 | 100 | 95 | 100 | 100 | 剩余为 `convertProductPrices` 空值组合分支 |
| `src/lib/tax-rate.ts` | `src/lib/tests/tax-rate.spec.ts` | unit-node | 28 | 100 | 100 | 100 | 100 | — |
| `src/lib/volume-discount.ts` | `src/lib/tests/volume-discount.spec.ts` | unit-node | 21 | 100 | 100 | 100 | 100 | — |
| `src/lib/shipping-rate-uniqueness.ts` | `src/lib/tests/shipping-rate-uniqueness.spec.ts` | unit-node | 7 | 100 | 100 | 100 | 100 | — |
| `src/lib/shipping-continents.ts` | `src/lib/tests/shipping-continents.spec.ts` | unit-node | 11 | 100 | 100 | 100 | 100 | — |
| `src/lib/commerce-shipping-rate.ts` | `src/lib/tests/commerce-shipping-rate.spec.ts` | unit-node | 14 | 100 | 97.29 | 100 | 100 | 剩余为 `countryIsoCode` 空值分支 |
| `src/lib/editorial-summary.ts` | `src/lib/tests/editorial-summary.spec.ts` | unit-node | 9 | 100 | 100 | 100 | 100 | — |
| `src/lib/editorial-board-selection.ts` | `src/lib/tests/editorial-board-selection.spec.ts` | unit-node | 7 | 100 | 100 | 100 | 100 | 板块关联变更归一化（锁定/可切换主板块）与「仅显示启用板块」清洗 |
| `src/lib/insight-pinned-display.ts` | `src/lib/tests/insight-pinned-display.spec.ts` | unit-node | 5 | 100 | 100 | 100 | 100 | 首页置顶资讯板块文案归属：优先排除置顶板块，仅剩置顶板块时回退 |
| `src/lib/editorial-boards.ts` | `src/lib/tests/editorial-boards.spec.ts` | unit-node | 7 | 96.87 | 93.1 | 100 | 100 | 置顶板块固定第一、系统板块声明顺序；剩余为排序比较的对称分支 |
| `src/lib/academy-certificate-number.ts` | `src/lib/tests/academy-certificate-number.spec.ts` | unit-node | 4 | 100 | 100 | 100 | 100 | 固定系统时间校验年份格式 |
| `src/lib/academy-exam-answer-display.ts` | `src/lib/tests/academy-exam-answer-display.spec.ts` | unit-node | 18 | 100 | 95.45 | 100 | 100 | — |
| `src/components/admin/admin-multilingual-name.tsx` | `src/components/admin/tests/admin-multilingual-name.client.spec.tsx` | unit-client | 6 | 100 | 100 | 100 | 100 | React 19 `createRoot` + `act`，jsdom |
| `src/server/http/handlers.ts` | `src/server/http/tests/app.api.spec.ts` | api | 11 | 100 | 100 | 100 | 100 | 与生产 Route Handler 共用同一工厂 |
| `src/server/http/app.ts` | `src/server/http/tests/app.api.spec.ts` | api | 11 | 100 | 95.23 | 100 | 100 | 仅剩 `headersSent` 防御分支；supertest 进程内 |

## HTTP 集成入口登记

| 路由 | 生产入口 | 装配 / 依赖注入 | 邻接测试 |
|---|---|---|---|
| `GET /api/front/insights/board-counts` | `src/app/api/front/insights/board-counts/route.ts` | `createBoardCountsHandlers(deps)` → `createApp(deps)` | `src/server/http/tests/app.api.spec.ts` |
| `OPTIONS /api/front/insights/board-counts` | 同上 | 同上 | 同上 |
| `GET /api/openapi` | `src/app/api/openapi/route.ts` | `createOpenApiHandler(deps)` → `createApp(deps)` | 同上 |

依赖注入约定：DB 查询结果（`getBoardCounts`）、站点默认语言（`resolveLocale`）、Swagger 规范（`getSwaggerSpec`）经 `deps` 注入隔离实例；不监听固定端口，不连接真实数据库。

## 豁免清单

| 模块 / 目录 | 豁免原因 | 后续处理 |
|---|---|---|
| `src/server/http/server.ts` | 纯进程启动入口（仅 `createServer(createApp()).listen(...)`），由运行时直接执行，不含业务逻辑 | 已在 `vitest.config.mts` 的 `coverage.exclude` 中排除；若新增逻辑需拆到可测模块 |
| `src/app/api/**/route.ts`（其余 249 个） | 本轮尚未逐条抽取 handler 工厂并建邻接 `*.api.spec.ts` | 按修改触发：改到哪个 Route Handler，就抽工厂 + 补邻接 `*.api.spec.ts` + 登记本矩阵 |
| `src/lib` 其余模块、`src/server/admin/**`、`src/components/**` | 未纳入本轮矩阵，不虚报覆盖率 | 按业务优先级逐批扩展，每批模块单独达到 ≥90% 后登记 |
| `src/components/editorial/board-multi-select.tsx` | 有邻接 jsdom smoke（`src/components/editorial/tests/board-multi-select.client.spec.tsx`，5 用例，含多语言标签 `Case Review (病例回顾)`、默认语言主名与 key 回退断言）；交互逻辑已抽到 `src/lib/editorial-board-selection.ts` 并纳入矩阵，标签格式化复用已覆盖的 `src/lib/multilingual-name.ts`，未做下拉选项的 DOM 交互模拟，故不计入覆盖率矩阵 | 如需覆盖下拉交互，引入 DOM 交互测试工具后补用例并加入 `coverage.include` |
| `scripts/**` 运维与数据回填脚本 | 一次性数据操作，非运行时交付路径 | 若长期复用再补 `scripts/**/*.spec.ts` |
| `hongyu-web`（独立仓库，47 个 `src/lib` 模块） | 本轮范围仅 `hongyu-admin`；该仓库未装 Vitest、无 `test` 脚本，不计入本仓库覆盖率矩阵 | 见 `AGENTS.md` §7：后续用 Vitest `unit-node`/`unit-client` 车道接入，优先 `article-toc.ts`、`hero-background-fit.ts`、`stats-bar-layout.ts`、`storefront-*-api.ts` 等纯逻辑，**不需要 Playwright** |
| `hongyu-course`（独立仓库，28 个 `src/lib` 模块） | 同上，本轮未纳入 | 见 `AGENTS.md` §7：后续优先 `academy-watch-progress.ts`、`format-lesson-duration.ts`、`format-file-size.ts`、`parse-page.ts`、`academy-progress-api.ts` 等纯逻辑，**不需要 Playwright** |

## 新增模块 / 入口登记流程

1. 源码新增模块或 Route Handler 时，在同一变更内建邻接 `tests/`（API 入口用 `*.api.spec.ts`，组件用 `*.client.spec.tsx`，其余用 `*.spec.ts`），至少 1 个真实入口用例。
2. 运行 focused 测试：`pnpm exec vitest run <新增测试路径>`；新增 API 入口用 `pnpm exec vitest run --project api <新增 *.api.spec.ts>`。
3. 若该模块加入覆盖率矩阵，同步在 `vitest.config.mts` 的 `coverage.include` 与下表登记，并确认四项指标 ≥90%。
4. 若暂不纳入，必须在本文件「豁免清单」登记原因与后续处理，避免矩阵缺项。

## 本轮暂缓项

- Playwright E2E 用例与配置（仅保留 `playwright` 依赖，未装 `@playwright/test`）。
- CI 流水线、Git hook、pre-commit（按约定本轮不实现；CI 卡点规范已写入 `AGENTS.md`）。
