import { createBoardCountsHandlers } from '@/server/http/handlers';

const handlers = createBoardCountsHandlers();

export const GET = handlers.GET;
export const OPTIONS = handlers.OPTIONS;
