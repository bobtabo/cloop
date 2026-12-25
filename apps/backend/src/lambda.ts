import { handle } from '@hono/aws-lambda';

import { app } from './app';

/** API Gateway → Lambda の入口（LocalStack・AWS）。 */
export const handler = handle(app);
