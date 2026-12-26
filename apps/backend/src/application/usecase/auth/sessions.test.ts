import { describe, expect, it, vi } from 'vitest';

import {
  REFRESH_TOKEN_REUSE_GRACE_SECONDS,
  REFRESH_TOKEN_TTL_DAYS,
  type SocialAuthorization,
} from '../../../domain/auth';
import { BusinessRuleError, ExternalServiceError, UnauthenticatedError } from '../../../domain/error';
import { refreshTokenGenerator } from '../../../infrastructure/auth/refresh-token';
import {
  fakeAuthServer,
  fakeSocialAuthVerifier,
  immediateTransactions,
  MemoryAccountRepository,
  MemoryRefreshTokenRepository,
} from '../../../test/auth-fakes';
import { captureLogger, sequentialIds } from '../../../test/helpers';
import { getMe, type LoginDeps, login, logout, refreshSession } from './sessions';

const authorization = (overrides: Partial<SocialAuthorization> = {}): SocialAuthorization => ({
  provider: 'google',
  platform: 'web',
  code: 'code-g1',
  codeVerifier: 'verifier',
  redirectUri: 'http://localhost:3000/auth/callback/google',
  nonce: 'nonce',
  ...overrides,
});

function setup() {
  let current = new Date('2026-12-26T10:00:00+09:00');
  const { logger, lines } = captureLogger();
  const accounts = new MemoryAccountRepository();
  const refreshTokens = new MemoryRefreshTokenRepository();
  const deps: LoginDeps = {
    accounts,
    refreshTokens,
    transactions: immediateTransactions,
    issuer: { issue: vi.fn(fakeAuthServer.issue) },
    tokens: refreshTokenGenerator,
    verifier: fakeSocialAuthVerifier,
    createId: sequentialIds(),
    now: () => current,
    logger,
  };
  const advance = (seconds: number) => {
    current = new Date(current.getTime() + seconds * 1000);
  };
  return { deps, accounts, refreshTokens, lines, advance, now: () => current };
}

describe('ログイン', () => {
  it('初回は登録し、2 回目は同じアカウントでログインする（連携のアバター・最終ログイン日時を更新する）', async () => {
    const { deps, accounts, refreshTokens } = setup();
    const first = await login(deps, authorization());
    expect(first).toMatchObject({ userId: 1, isNewUser: true, accessToken: 'jwt-1' });
    expect(accounts.settings.get(1)).toEqual({
      region: null,
      temperatureTendency: 'normal',
      lifestyle: null,
      version: 0,
    });
    // リフレッシュトークンは値ではなくハッシュだけを保存する
    expect(refreshTokens.rows[0]).toMatchObject({
      userId: 1,
      provider: 'google',
      familyId: '00000000-0000-4000-8000-000000000001',
      tokenHash: refreshTokenGenerator.hash(first.refreshToken),
      expiresAt: new Date(deps.now().getTime() + REFRESH_TOKEN_TTL_DAYS * 86_400_000),
    });

    accounts.links[0]!.avatarUrl = 'https://old.example.test/a.png';
    const second = await login(deps, authorization());
    expect(second).toMatchObject({ userId: 1, isNewUser: false });
    expect(accounts.links[0]!.avatarUrl).toBe('https://avatar.example.test/g1.png');
    // ログインごとに新しい系列を作る
    expect(refreshTokens.rows[1]!.familyId).not.toBe(refreshTokens.rows[0]!.familyId);
  });

  it('別のプロバイダーは、メールアドレスが同じでも別のアカウントにする（自動で紐付けない）', async () => {
    const { deps } = setup();
    await login(deps, authorization({ provider: 'google', code: 'code-same' }));
    const line = await login(deps, authorization({ provider: 'line', code: 'code-same' }));
    expect(line).toMatchObject({ userId: 2, isNewUser: true });
  });

  it('同時の初回ログインで先を越されたら、作られた方のアカウントでログインする', async () => {
    const { deps, accounts } = setup();
    const register = accounts.register.bind(accounts);
    vi.spyOn(accounts, 'findUserIdByProvider').mockResolvedValueOnce(null);
    await register({ provider: 'google', providerUserId: 'g1', email: null, avatarUrl: null }, deps.now());
    const result = await login(deps, authorization());
    expect(result).toMatchObject({ userId: 1, isNewUser: false });
  });

  it('認証結果の検証の失敗・JWT の発行の失敗は、そのまま伝える', async () => {
    const { deps, refreshTokens } = setup();
    await expect(login(deps, authorization({ code: 'bad-code' }))).rejects.toBeInstanceOf(BusinessRuleError);
    deps.issuer.issue = () => Promise.reject(new ExternalServiceError('auth_server'));
    await expect(login(deps, authorization())).rejects.toBeInstanceOf(ExternalServiceError);
    expect(refreshTokens.rows).toHaveLength(0);
  });
});

describe('リフレッシュ', () => {
  it('新しいリフレッシュトークンに置き換え、同じ系列を引き継ぐ', async () => {
    const { deps, refreshTokens } = setup();
    const { refreshToken } = await login(deps, authorization({ provider: 'line' }));
    const next = await refreshSession(deps, refreshToken);
    expect(next.accessToken).toBe('jwt-1');
    expect(next.refreshToken).not.toBe(refreshToken);
    expect(refreshTokens.rows[0]!.usedAt).not.toBeNull();
    expect(refreshTokens.rows[1]).toMatchObject({ familyId: refreshTokens.rows[0]!.familyId, provider: 'line' });
    // 置き換えたトークンでも、続けてリフレッシュできる
    await expect(refreshSession(deps, next.refreshToken)).resolves.toMatchObject({ accessToken: 'jwt-1' });
  });

  it('置き換えた直後の古いトークンは受け付ける（複数のタブの同時のリフレッシュ）', async () => {
    const { deps, refreshTokens, advance } = setup();
    const { refreshToken } = await login(deps, authorization());
    await refreshSession(deps, refreshToken);
    advance(REFRESH_TOKEN_REUSE_GRACE_SECONDS);
    await expect(refreshSession(deps, refreshToken)).resolves.toMatchObject({ accessToken: 'jwt-1' });
    expect(refreshTokens.rows.every((row) => row.revokedAt === null)).toBe(true);
  });

  it('時間を過ぎて使用済みのトークンが使われたら、系列をすべて無効にする（再使用の検知）', async () => {
    const { deps, refreshTokens, advance, lines } = setup();
    const { refreshToken } = await login(deps, authorization());
    const other = await login(deps, authorization());
    const next = await refreshSession(deps, refreshToken);
    advance(REFRESH_TOKEN_REUSE_GRACE_SECONDS + 1);
    await expect(refreshSession(deps, refreshToken)).rejects.toMatchObject({ reason: 'refresh_token_reused' });
    await expect(refreshSession(deps, next.refreshToken)).rejects.toMatchObject({ reason: 'refresh_token_revoked' });
    // ほかの端末（別の系列）は続けて使える
    await expect(refreshSession(deps, other.refreshToken)).resolves.toBeDefined();
    expect(refreshTokens.rows.filter((row) => row.revokedAt !== null)).toHaveLength(2);
    expect(lines.some((line) => line.message === 'refresh_token_reused')).toBe(true);
  });

  it('見つからない・期限切れのトークンは 401', async () => {
    const { deps, advance } = setup();
    await expect(refreshSession(deps, 'unknown')).rejects.toMatchObject({ reason: 'refresh_token_not_found' });
    const { refreshToken } = await login(deps, authorization());
    advance(REFRESH_TOKEN_TTL_DAYS * 86_400);
    await expect(refreshSession(deps, refreshToken)).rejects.toMatchObject({ reason: 'refresh_token_expired' });
  });

  it('認可サーバーを待つ間にログアウトされたら、新しいトークンを作らない', async () => {
    const { deps, refreshTokens } = setup();
    const { refreshToken } = await login(deps, authorization());
    deps.issuer.issue = async (userId) => {
      await logout(deps, userId, refreshToken);
      return fakeAuthServer.issue(userId);
    };
    await expect(refreshSession(deps, refreshToken)).rejects.toMatchObject({ reason: 'refresh_token_revoked' });
    expect(refreshTokens.rows).toHaveLength(1);
  });

  it('JWT の発行に失敗したら置き換えない（手元のトークンで再試行できる）', async () => {
    const { deps, refreshTokens, advance } = setup();
    const { refreshToken } = await login(deps, authorization());
    deps.issuer.issue = () => Promise.reject(new ExternalServiceError('auth_server'));
    await expect(refreshSession(deps, refreshToken)).rejects.toBeInstanceOf(ExternalServiceError);
    expect(refreshTokens.rows).toHaveLength(1);
    expect(refreshTokens.rows[0]!.usedAt).toBeNull();

    deps.issuer.issue = fakeAuthServer.issue;
    advance(REFRESH_TOKEN_REUSE_GRACE_SECONDS + 1);
    await expect(refreshSession(deps, refreshToken)).resolves.toMatchObject({ accessToken: 'jwt-1' });
  });
});

describe('ログアウト', () => {
  it('その端末の系列を無効にする。ほかのユーザーのトークン・見つからないトークンは何もしない', async () => {
    const { deps, refreshTokens } = setup();
    const mine = await login(deps, authorization());
    const next = await refreshSession(deps, mine.refreshToken);
    const others = await login(deps, authorization({ code: 'code-g2' }));

    await logout(deps, 1, others.refreshToken);
    await logout(deps, 1, 'unknown');
    await logout(deps, 1, null);
    expect(refreshTokens.rows.every((row) => row.revokedAt === null)).toBe(true);

    await logout(deps, 1, next.refreshToken);
    await expect(refreshSession(deps, next.refreshToken)).rejects.toBeInstanceOf(UnauthenticatedError);
    await expect(refreshSession(deps, others.refreshToken)).resolves.toBeDefined();
  });
});

describe('ログイン中のユーザー', () => {
  it('最後にログイン・リフレッシュした系列のプロバイダーと、そのアバターを返す', async () => {
    const { deps, accounts } = setup();
    await login(deps, authorization({ provider: 'google', code: 'code-u' }));
    expect(await getMe(deps, 1)).toEqual({ loginProvider: 'google', avatarUrl: 'https://avatar.example.test/u.png' });

    // Amazon の連携を足してログインした（アバターは無い。ほかのプロバイダーのもので代用しない）
    accounts.links.push({
      userId: 1,
      provider: 'amazon',
      providerUserId: 'a1',
      linkedAt: new Date(),
      email: null,
      avatarUrl: null,
      lastLoginAt: null,
    });
    await login(deps, authorization({ provider: 'amazon', code: 'code-a1' }));
    expect(await getMe(deps, 1)).toEqual({ loginProvider: 'amazon', avatarUrl: null });

    // 連携を解除したプロバイダーでログイン中なら、アバターは null
    accounts.links.splice(
      accounts.links.findIndex((l) => l.provider === 'amazon'),
      1,
    );
    expect(await getMe(deps, 1)).toEqual({ loginProvider: 'amazon', avatarUrl: null });
  });

  it('有効な系列が無ければ 401', async () => {
    const { deps } = setup();
    await expect(getMe(deps, 1)).rejects.toMatchObject({ reason: 'no_active_session' });
  });
});
