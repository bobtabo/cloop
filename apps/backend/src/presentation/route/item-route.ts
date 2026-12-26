import { Hono } from 'hono';

import type { IdempotencyStore } from '../../application/port/idempotency-store';
import { ItemController, type ItemControllerDeps } from '../controller/item-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { DEFAULT_IDEMPOTENCY, idempotency } from '../middleware/idempotency';
import { validate } from '../middleware/validate';

/** アイテム管理（クローゼット）のルート（URL・ミドルウェアと ItemController の対応付け。#32）。 */
export function itemRoute(
  deps: ItemControllerDeps & { authenticate: Authenticator; idempotencyStore: IdempotencyStore },
) {
  const controller = new ItemController(deps);
  const addIdempotency = idempotency(deps.idempotencyStore, {
    ...DEFAULT_IDEMPOTENCY,
    refreshReplay: (body, c) => controller.replayAdd(body, c),
  });

  return new Hono<AppEnv>()
    .post('/items/store', deps.authenticate, validate('createItems'), addIdempotency, (c) => controller.add(c))
    .get('/items', deps.authenticate, validate('listItems'), (c) => controller.list(c))
    .get('/items/:id', deps.authenticate, validate('getItem'), (c) => controller.detail(c))
    .put('/items/:id/update', deps.authenticate, validate('updateItem'), (c) => controller.update(c))
    .patch('/items/:id/favorite', deps.authenticate, validate('favoriteItem'), (c) => controller.favorite(c))
    .delete('/items/:id/delete', deps.authenticate, validate('deleteItem'), (c) => controller.delete(c));
}
