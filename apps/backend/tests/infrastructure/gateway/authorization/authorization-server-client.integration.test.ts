/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { ExternalServiceError } from '../../../../src/errors/external-service-error';
import { captureLogger } from '../../../helpers/test-helpers';
import { createExternalFetch } from '../../../../src/infrastructure/gateway/common/external-fetch';
import { AuthorizationServerClient } from '../../../../src/infrastructure/gateway/authorization/authorization-server-client';

const { AUTH_SERVER_URL, AUTH_CLIENT_IDENTIFIER, AUTH_CLIENT_TOKEN } = process.env;
const configured = Boolean(AUTH_SERVER_URL && AUTH_CLIENT_IDENTIFIER && AUTH_CLIENT_TOKEN);

// 実際の認可サーバーを使う、設定（apps/backend/.env）が無ければスキップする（CI は偽物の単体テストだけ）
describe.skipIf(!configured)('認可サーバー（実物）', () => {
  // スキップするときも describe の中は実行されるため、クライアントはテストの中で作る
  const createClient = () => {
    const { logger } = captureLogger();
    return new AuthorizationServerClient(
      { fetch: createExternalFetch(logger), logger },
      { baseUrl: AUTH_SERVER_URL!, clientIdentifier: AUTH_CLIENT_IDENTIFIER!, accessToken: AUTH_CLIENT_TOKEN! },
    );
  };

  it('発行した JWT を検証でき、会員 ID がユーザー ID と一致する', async () => {
    const client = createClient();
    const token = await client.issue(12345);
    expect(await client.verify(token)).toEqual({ memberId: '12345' });
  });

  it('改ざんした JWT は検証できない', async () => {
    const client = createClient();
    const token = await client.issue(12345);
    await expect(client.verify(`${token.slice(0, -4)}AAAA`)).rejects.toBeInstanceOf(ExternalServiceError);
  });
});
