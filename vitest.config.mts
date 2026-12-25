import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

function resolvePath(path: string) {
  return fileURLToPath(new URL(path, import.meta.url));
}

/**
 * 分层车道：
 * - unit-node：服务端纯函数 / 领域逻辑（node）
 * - unit-client：浏览器侧组件与 DOM 行为（jsdom，*.client.spec.tsx）
 * - api：进程内 HTTP 集成，supertest 打 createApp(deps)（*.api.spec.ts）
 *
 * 本地只跑与 diff 相关的 focused 用例，不默认全仓扫测试；
 * 覆盖率矩阵阈值见 TEST_MATRIX.md。
 */
export default defineConfig({
  resolve: {
    alias: {
      '@': resolvePath('./src'),
      '@C': resolvePath('./src/components/ui'),
      'server-only': resolvePath('./scripts/server-only-stub.cjs'),
    },
  },
  test: {
    globals: false,
    clearMocks: true,
    restoreMocks: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'unit-node',
          environment: 'node',
          include: ['src/**/tests/**/*.spec.ts'],
          exclude: ['src/**/tests/**/*.client.spec.ts', 'src/**/tests/**/*.api.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'unit-client',
          environment: 'jsdom',
          include: ['src/**/tests/**/*.client.spec.tsx', 'src/**/tests/**/*.client.spec.ts'],
          exclude: ['src/**/tests/**/*.api.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'api',
          environment: 'node',
          include: ['src/**/tests/**/*.api.spec.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: './coverage',
      include: [
        'src/lib/multilingual-name.ts',
        'src/lib/pick-translation-for-display.ts',
        'src/lib/admin-default-locale-save.ts',
        'src/lib/locale-draft-persistence.ts',
        'src/lib/admin-navigation.ts',
        'src/lib/admin-list-query.ts',
        'src/lib/front-cors.ts',
        'src/lib/front-request-locale.ts',
        'src/lib/website-config.ts',
        'src/lib/slug.ts',
        'src/lib/currency-exchange.ts',
        'src/lib/tax-rate.ts',
        'src/lib/volume-discount.ts',
        'src/lib/shipping-rate-uniqueness.ts',
        'src/lib/shipping-continents.ts',
        'src/lib/commerce-shipping-rate.ts',
        'src/lib/editorial-summary.ts',
        'src/lib/editorial-board-selection.ts',
        'src/lib/insight-pinned-display.ts',
        'src/lib/editorial-boards.ts',
        'src/lib/academy-certificate-number.ts',
        'src/lib/academy-exam-answer-display.ts',
        'src/components/admin/admin-multilingual-name.tsx',
        'src/server/http/**/*.ts',
      ],
      exclude: ['src/**/tests/**', 'src/server/http/tests/**', 'src/server/http/server.ts'],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 90,
        statements: 90,
      },
    },
  },
  server: {
    fs: {
      allow: [rootDir],
    },
  },
});
