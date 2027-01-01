/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createMiddleware } from 'hono/factory';

import { UserActiveCheckDto } from '../../application/user/dto/user-active-check-dto';
import { UserActiveCheck } from '../../application/user/user-active-check';
import { UserService, type UserServiceDeps } from '../../application/user/user-service';
import type { AppEnv } from '../http/env';
import type { Authenticator } from './authenticate';
import { requireUserId } from './authenticate';

/**
 * 利用停止中の利用者の API を止めるミドルウェアを作ります（ログイン状態の確認のあとに使う）。
 * ログイン・ログアウト・ログイン中のユーザー・退会の API には使いません。
 *
 * @param deps - ユーザーの Service の依存（ロガーを除く）
 * @returns ミドルウェア
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function activeUserGuard(deps: Omit<UserServiceDeps, 'logger'>): Authenticator {
  return createMiddleware<AppEnv>(async (c, next) => {
    const service = new UserService({ ...deps, logger: c.get('logger') });
    await new UserActiveCheck(service).execute(new UserActiveCheckDto(requireUserId(c)));
    await next();
  });
}
