import { describe, expect, it } from 'vitest';

import { UnauthenticatedError } from '../../domain/error';
import { captureLogger } from '../../test/helpers';
import { createExternalFetch } from '../external/fetch';
import { createAuthServerClient } from './auth-server-client';

const { AUTH_SERVER_URL, AUTH_CLIENT_IDENTIFIER, AUTH_CLIENT_TOKEN } = process.env;
const configured = Boolean(AUTH_SERVER_URL && AUTH_CLIENT_IDENTIFIER && AUTH_CLIENT_TOKEN);

// 実際の認可サーバーを使う。設定（apps/backend/.env）が無ければスキップする（CI は偽物の単体テストだけ。#52）
describe.skipIf(!configured)('認可サーバー（実物）', () => {
  // スキップするときも describe の中は実行されるため、クライアントはテストの中で作る
  const createClient = () => {
    const { logger } = captureLogger();
    return createAuthServerClient(
      { fetch: createExternalFetch(logger), logger },
      { baseUrl: AUTH_SERVER_URL!, clientIdentifier: AUTH_CLIENT_IDENTIFIER!, accessToken: AUTH_CLIENT_TOKEN! },
    );
  };

  it('発行した JWT を検証でき、会員 ID がユーザー ID に戻る', async () => {
    const client = createClient();
    const token = await client.issue(12345);
    const result = await client.verify(token);
    expect(result.userId).toBe(12345);
    expect(result.expiresAt).toBeGreaterThan(Date.now() / 1000);
  });

  it('改ざんした JWT は 401', async () => {
    const client = createClient();
    const token = await client.issue(12345);
    await expect(client.verify(`${token.slice(0, -4)}AAAA`)).rejects.toBeInstanceOf(UnauthenticatedError);
  });
});
