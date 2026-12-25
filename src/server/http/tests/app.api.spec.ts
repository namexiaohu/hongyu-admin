import type { IncomingMessage, ServerResponse } from 'node:http';

import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { GET as boardCountsRouteGet, OPTIONS as boardCountsRouteOptions } from '@/app/api/front/insights/board-counts/route';
import { GET as openapiRouteGet } from '@/app/api/openapi/route';
import { LOCALE_REQUEST_HEADER } from '@/lib/i18n';
import { createApp, type HttpAppDeps } from '@/server/http/app';
import { defaultBoardCountsDeps } from '@/server/http/handlers';

const boardCountsFixture = {
  locale: 'zh-CN',
  total: 2,
  boards: [
    { boardKey: 'case', name: '病例回顾', description: '临床病例与术者经验', count: 2 },
    { boardKey: 'paper', name: '行业论文', description: '', count: 1 },
  ],
};

function createIsolatedDeps(): HttpAppDeps {
  return {
    boardCounts: {
      resolveLocale: vi.fn(async (req) => (
        req.headers.get(LOCALE_REQUEST_HEADER)?.trim()
        || req.nextUrl.searchParams.get('locale')?.trim()
        || 'en'
      )),
      getBoardCounts: vi.fn(async () => boardCountsFixture),
    },
    openapi: {
      getSwaggerSpec: vi.fn(() => ({ openapi: '3.0.3', info: { title: 'Test API', version: '1.0.0' }, paths: {} })),
    },
  };
}

describe('GET /api/front/insights/board-counts (in-process)', () => {
  it('returns board counts with description and supplementary CORS headers', async () => {
    const app = createApp(createIsolatedDeps());
    const response = await request(app).get('/api/front/insights/board-counts');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(boardCountsFixture);
    expect(response.headers['access-control-allow-methods']).toContain('GET');
    expect(response.headers['access-control-allow-headers']).toContain(LOCALE_REQUEST_HEADER);
    expect('access-control-allow-origin' in response.headers).toBe(false);
  });

  it('passes the nextRequest to the injected locale resolver and board-count service', async () => {
    const deps = createIsolatedDeps();
    const response = await request(createApp(deps))
      .get('/api/front/insights/board-counts?locale=es')
      .set(LOCALE_REQUEST_HEADER, ' zh-CN ');

    expect(response.status).toBe(200);
    expect(deps.boardCounts?.resolveLocale).toHaveBeenCalledTimes(1);
    expect(deps.boardCounts?.getBoardCounts).toHaveBeenCalledWith('zh-CN');
  });

  it('propagates query locale when the header is absent', async () => {
    const deps = createIsolatedDeps();
    await request(createApp(deps)).get('/api/front/insights/board-counts?locale=de');
    expect(deps.boardCounts?.getBoardCounts).toHaveBeenCalledWith('de');
  });

  it('returns 500 JSON when the injected data service fails', async () => {
    const deps = createIsolatedDeps();
    deps.boardCounts!.getBoardCounts = vi.fn(async () => {
      throw new Error('isolated db unavailable');
    });
    const response = await request(createApp(deps)).get('/api/front/insights/board-counts');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal Server Error' });
  });

  it('rejects unsupported methods on this route', async () => {
    const response = await request(createApp(createIsolatedDeps()))
      .post('/api/front/insights/board-counts');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Not Found' });
  });
});

describe('OPTIONS /api/front/insights/board-counts (in-process)', () => {
  it('returns 204 with CORS headers', async () => {
    const response = await request(createApp(createIsolatedDeps()))
      .options('/api/front/insights/board-counts');
    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-methods']).toContain('OPTIONS');
    expect(response.headers['access-control-allow-headers']).toContain('X-Guest-Order-Token');
  });
});

describe('GET /api/openapi (in-process)', () => {
  it('returns the injected spec with no-store cache header', async () => {
    const deps = createIsolatedDeps();
    const response = await request(createApp(deps)).get('/api/openapi');
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.info.title).toBe('Test API');
    expect(deps.openapi?.getSwaggerSpec).toHaveBeenCalledTimes(1);
  });
});

describe('createApp routing and defaults', () => {
  it('returns 404 JSON for unknown paths', async () => {
    const response = await request(createApp(createIsolatedDeps())).get('/api/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Not Found' });
  });

  it('wires production dependencies by default without requiring explicit deps', () => {
    expect(defaultBoardCountsDeps.getBoardCounts).toBeTypeOf('function');
    expect(defaultBoardCountsDeps.resolveLocale).toBeTypeOf('function');
    expect(createApp()).toBeTypeOf('function');
  });

  it('keeps production Next Route Handlers wired to the shared handler factories', () => {
    expect(boardCountsRouteGet).toBeTypeOf('function');
    expect(boardCountsRouteOptions).toBeTypeOf('function');
    expect(openapiRouteGet).toBeTypeOf('function');
  });

  it('tolerates array, undefined and missing Node request headers', async () => {
    const deps = createIsolatedDeps();
    const handler = createApp(deps);

    async function invokeRaw(
      headers: Record<string, string | string[] | undefined>,
      url?: string,
      method?: string,
    ) {
      let status = 0;
      let body = '';
      const response = {
        headersSent: false,
        writeHead(this: { headersSent: boolean }, code: number) {
          status = code;
          this.headersSent = true;
          return this;
        },
        end(this: { headersSent: boolean }, chunk?: string | Buffer) {
          body += chunk?.toString() ?? '';
          return this;
        },
      } as unknown as ServerResponse;
      await handler({ headers, url, method } as unknown as IncomingMessage, response);
      return { status, body };
    }

    const ok = await invokeRaw(
      { host: ['localhost:5101'], [LOCALE_REQUEST_HEADER]: ['zh-CN'], 'x-ignored': undefined },
      '/api/front/insights/board-counts',
      'GET',
    );
    expect(ok.status).toBe(200);
    expect(JSON.parse(ok.body)).toEqual(boardCountsFixture);
    expect(deps.boardCounts?.getBoardCounts).toHaveBeenCalled();

    const fallbackHost = await invokeRaw(
      { host: undefined },
      '/api/front/insights/board-counts?locale=es',
      'GET',
    );
    expect(fallbackHost.status).toBe(200);
    expect(JSON.parse(fallbackHost.body)).toEqual(boardCountsFixture);

    const missing = await invokeRaw({ host: undefined }, '/', 'GET');
    expect(missing.status).toBe(404);
    expect(JSON.parse(missing.body)).toEqual({ error: 'Not Found' });
  });
});
