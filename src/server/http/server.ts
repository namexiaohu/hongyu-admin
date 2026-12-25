import { createServer } from 'node:http';

import { createApp } from '@/server/http/app';

const port = Number(process.env.HTTP_PORT ?? 5101);

createServer(createApp()).listen(port, () => {
  console.log(`HTTP app listening on http://localhost:${port}`);
});
