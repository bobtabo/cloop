import { serve } from '@hono/node-server';

import { bootstrap } from './bootstrap';

/** ローカルで Lambda を介さずに動かすための入口。 */
const { app, logger } = await bootstrap();
const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, (info) => {
  logger.info('server_started', { url: `http://localhost:${info.port}/api` });
});
