import { serve } from '@hono/node-server';

import { app } from './app';

/** ローカルで Lambda を介さずに動かすための入口。 */
const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`cloop backend: http://localhost:${info.port}/api`);
});
