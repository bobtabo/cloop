/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { AnnouncementController, type AnnouncementControllerDeps } from '../controller/announcement-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 管理サイトのお知らせの管理の Route を作ります。
 *
 * @param deps - Controller の依存と、管理サイトの認証
 * @returns ルート
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function announcementRoute(deps: AnnouncementControllerDeps & { authenticateAdmin: Authenticator }) {
  const controller = new AnnouncementController(deps);
  return new Hono<AppEnv>()
    .get('/admin/announcements', deps.authenticateAdmin, validate('listAdminAnnouncements'), (c) => controller.list(c))
    .post('/admin/announcements/store', deps.authenticateAdmin, validate('storeAnnouncement'), (c) =>
      controller.store(c),
    )
    .get('/admin/announcements/:id', deps.authenticateAdmin, validate('getAdminAnnouncement'), (c) =>
      controller.detail(c),
    )
    .put('/admin/announcements/:id/update', deps.authenticateAdmin, validate('updateAnnouncement'), (c) =>
      controller.update(c),
    )
    .get('/admin/announcements/:id/revisions', deps.authenticateAdmin, validate('listAnnouncementRevisions'), (c) =>
      controller.revisions(c),
    );
}
