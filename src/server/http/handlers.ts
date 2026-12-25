import { NextResponse } from 'next/server';

import { frontCorsHeaders } from '@/lib/front-cors';
import { resolveFrontRequestLocale } from '@/lib/front-request-locale';
import { getSwaggerSpec } from '@/lib/swagger';
import { getStorefrontInsightsBoardCounts } from '@/server/storefront/insights';

/**
 * Route handler 工厂：生产 Route 与进程内 createApp(deps) 共用同一实现，
 * 仅把 DB / 站点语言等外部依赖通过 deps 暴露，便于测试注入隔离实例。
 */

export type BoardCountsDeps = {
  resolveLocale: typeof resolveFrontRequestLocale;
  getBoardCounts: typeof getStorefrontInsightsBoardCounts;
};

export const defaultBoardCountsDeps: BoardCountsDeps = {
  resolveLocale: resolveFrontRequestLocale,
  getBoardCounts: getStorefrontInsightsBoardCounts,
};

export function createBoardCountsHandlers(deps: BoardCountsDeps = defaultBoardCountsDeps) {
  return {
    async GET(request: Parameters<BoardCountsDeps['resolveLocale']>[0]) {
      const locale = await deps.resolveLocale(request);
      const payload = await deps.getBoardCounts(locale);
      return NextResponse.json(payload, { headers: frontCorsHeaders() });
    },
    OPTIONS() {
      return new NextResponse(null, { status: 204, headers: frontCorsHeaders() });
    },
  };
}

export type OpenApiDeps = {
  getSwaggerSpec: typeof getSwaggerSpec;
};

export const defaultOpenApiDeps: OpenApiDeps = {
  getSwaggerSpec,
};

export function createOpenApiHandler(deps: OpenApiDeps = defaultOpenApiDeps) {
  return async function GET() {
    return NextResponse.json(deps.getSwaggerSpec(), {
      headers: { 'Cache-Control': 'no-store' },
    });
  };
}
