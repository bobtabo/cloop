/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import {
  PublishedContentController,
  type PublishedContentControllerDeps,
} from '../controller/published-content-controller';
import type { AppEnv } from '../http/env';
import { validate } from '../middleware/validate';

/**
 * 公開中のお知らせ・利用規約・プライバシーポリシーの Route を作ります（ログインしていなくても使える）。
 *
 * @param deps - Controller の依存
 * @returns ルート
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function publishedContentRoute(deps: PublishedContentControllerDeps) {
  const controller = new PublishedContentController(deps);
  return new Hono<AppEnv>()
    .get('/announcements', validate('listAnnouncements'), (c) => controller.announcements(c))
    .get('/announcements/:id', validate('getAnnouncement'), (c) => controller.announcement(c))
    .get('/policies/:kind', validate('getPolicy'), (c) => controller.policy(c));
}
