/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import type { IdempotencyStore } from '../../support/cache/idempotency-store';
import { WearRecordController, type WearRecordControllerDeps } from '../controller/wear-record-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { DEFAULT_IDEMPOTENCY, idempotency } from '../middleware/idempotency';
import { validate } from '../middleware/validate';

/**
 * 着用履歴のルート（URL・ミドルウェアと WearRecordController の対応付け、#32）を作ります。
 *
 * @param deps - Controller の部品・認証のミドルウェア・冪等キーの保持先
 * @returns ルート
 */
export function wearRecordRoute(
  deps: WearRecordControllerDeps & { authenticate: Authenticator; idempotencyStore: IdempotencyStore },
) {
  const controller = new WearRecordController(deps);
  const addIdempotency = idempotency(deps.idempotencyStore, {
    ...DEFAULT_IDEMPOTENCY,
    refreshReplay: (body, c) => controller.replayAdd(body, c),
  });

  return new Hono<AppEnv>()
    .post('/wear-records/store', deps.authenticate, validate('createWearRecord'), addIdempotency, (c) =>
      controller.add(c),
    )
    .get('/wear-records', deps.authenticate, validate('listWearRecords'), (c) => controller.list(c))
    .get('/wear-records/calendar', deps.authenticate, validate('listWearRecordCalendar'), (c) => controller.calendar(c))
    .get('/wear-records/:id', deps.authenticate, validate('getWearRecord'), (c) => controller.detail(c))
    .put('/wear-records/:id/update', deps.authenticate, validate('updateWearRecord'), (c) => controller.update(c))
    .put('/wear-records/:id/evaluation/update', deps.authenticate, validate('updateWearRecordEvaluation'), (c) =>
      controller.updateEvaluation(c),
    )
    .delete('/wear-records/:id/delete', deps.authenticate, validate('deleteWearRecord'), (c) => controller.delete(c));
}
