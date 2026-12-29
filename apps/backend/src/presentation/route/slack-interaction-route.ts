/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import {
  SlackInteractionController,
  type SlackInteractionControllerDeps,
} from '../controller/slack-interaction-controller';
import type { AppEnv } from '../http/env';

/**
 * Slack からの操作のルートを作ります。
 * 管理サイトのログイン状態ではなく、Slack の署名で確かめます。
 *
 * @param deps - Controller の依存
 * @returns ルート
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function slackInteractionRoute(deps: SlackInteractionControllerDeps) {
  const controller = new SlackInteractionController(deps);
  return new Hono<AppEnv>().post('/admin/slack/interactions', (c) => controller.handle(c));
}
