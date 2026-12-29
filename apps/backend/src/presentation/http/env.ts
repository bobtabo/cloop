/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { OperationId, ValidatedRequest } from '@cloop/api';
import type { operations } from '@cloop/api';

import type { Logger } from '../../support/logging/logger';
import type { AdminSession } from './admin-session';
import type { LoginSession } from './login-session';

/**
 * Lambda から渡される値（@hono/aws-lambda の c.env）。
 * ローカルの Node.js では無い。
 */
export type LambdaBindings = {
  requestContext?: { requestId?: string };
};

/** ハンドラー・ミドルウェアの共通の型。 */
export type AppEnv = {
  Bindings: LambdaBindings;
  Variables: {
    /** リクエスト ID（API Gateway のリクエスト ID、#49）。 */
    requestId: string;
    logger: Logger;
    /** ログイン中のユーザー ID（認証のミドルウェアが、ログイン状態を確かめて設定する）。 */
    userId?: number;
    /** いまのログイン状態（認証のミドルウェアが設定する）。 */
    loginSession?: LoginSession;
    /** 管理サイトのログイン状態（`adminAuthenticator` を通ったルートだけ）。 */
    adminSession?: AdminSession;
    /** 形式の検証を通って整えた値（validate のミドルウェアが設定する）。 */
    input: ValidatedRequest;
  };
};

type JsonBody<Op extends OperationId> = operations[Op] extends {
  requestBody?: { content: { 'application/json': infer Body } };
}
  ? Body
  : never;

/** validate(operationId) を通った本文の型（OpenAPI から生成した型）。 */
export type BodyOf<Op extends OperationId> = JsonBody<Op>;
