/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import type { RateLimitStore } from '../../support/cache/rate-limit-store';
import { SuggestionController, type SuggestionControllerDeps } from '../controller/suggestion-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { rateLimit, type RateLimitRule } from '../middleware/rate-limit';
import { validate } from '../middleware/validate';

/** 提案・再提案の回数の上限（AI の利用枠とコストを抑える。提案と再提案で合わせて数える）。 */
export const SUGGESTION_RATE_LIMIT: RateLimitRule = { name: 'suggestion', limit: 30, windowSeconds: 60 * 60 };

/**
 * コーディネート提案のルートを作ります（#2・#35）。
 *
 * @param deps - 依存する部品・認証・回数制限の数え先
 * @returns ルート
 */
export function suggestionRoute(
  deps: SuggestionControllerDeps & { authenticate: Authenticator; rateLimitStore: RateLimitStore },
) {
  const controller = new SuggestionController(deps);
  return new Hono<AppEnv>()
    .post(
      '/suggestions/store',
      deps.authenticate,
      rateLimit(deps.rateLimitStore, SUGGESTION_RATE_LIMIT),
      validate('createSuggestion'),
      (c) => controller.add(c),
    )
    .post(
      '/suggestion-regenerations/store',
      deps.authenticate,
      rateLimit(deps.rateLimitStore, SUGGESTION_RATE_LIMIT),
      validate('createSuggestionRegeneration'),
      (c) => controller.addRegeneration(c),
    )
    .patch('/suggestions/revert', deps.authenticate, (c) => controller.revert(c))
    .get('/suggestions/current', deps.authenticate, (c) => controller.current(c));
}
