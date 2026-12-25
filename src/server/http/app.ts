import type { IncomingMessage, ServerResponse } from 'node:http';

import { NextRequest } from 'next/server';

import {
  createBoardCountsHandlers,
  createOpenApiHandler,
  defaultBoardCountsDeps,
  defaultOpenApiDeps,
  type BoardCountsDeps,
  type OpenApiDeps,
} from '@/server/http/handlers';

export type HttpAppDeps = {
  boardCounts?: Partial<BoardCountsDeps>;
  openapi?: Partial<OpenApiDeps>;
};

function toNextRequest(request: IncomingMessage, url: URL): NextRequest {
  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else {
      headers.set(key, value);
    }
  }
  return new NextRequest(url, {
    method: request.method as string,
    headers,
  });
}

async function writeResponse(response: Response, target: ServerResponse) {
  const body = Buffer.from(await response.arrayBuffer());
  const headers: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    headers[key] = value;
  });
  target.writeHead(response.status, headers);
  target.end(body);
}

/**
 * 进程内 HTTP 装配器：供 supertest 直接调用，不监听固定端口。
 * DB、站点语言、Swagger 规范等依赖全部经 deps 注入，生产默认使用真实实现。
 */
export function createApp(deps: HttpAppDeps = {}) {
  const boardCounts = createBoardCountsHandlers({ ...defaultBoardCountsDeps, ...deps.boardCounts });
  const openapi = createOpenApiHandler({ ...defaultOpenApiDeps, ...deps.openapi });

  return async function httpHandler(request: IncomingMessage, response: ServerResponse) {
    try {
      const hostHeader = request.headers.host;
      const host = (Array.isArray(hostHeader) ? hostHeader[0] : hostHeader) || 'localhost';
      const url = new URL(request.url as string, `http://${host}`);
      const pathname = url.pathname;

      if (pathname === '/api/front/insights/board-counts') {
        if (request.method === 'OPTIONS') {
          return writeResponse(boardCounts.OPTIONS(), response);
        }
        if (request.method === 'GET') {
          return writeResponse(await boardCounts.GET(toNextRequest(request, url)), response);
        }
      }

      if (pathname === '/api/openapi' && request.method === 'GET') {
        return writeResponse(await openapi(), response);
      }

      response.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify({ error: 'Not Found' }));
    } catch {
      if (!response.headersSent) {
        response.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
        response.end(JSON.stringify({ error: 'Internal Server Error' }));
      }
    }
  };
}
