import type { Provider } from '@cloop/shared';

export * from './repository';

/** クライアントの種類（その環境の cloop のクライアント ID を選ぶため。#25）。 */
export type Platform = 'web' | 'ios' | 'android';

/** ソーシャルログインの認可の結果（クライアントがバックエンドに送る値。#25）。 */
export type SocialAuthorization = {
  provider: Provider;
  platform: Platform;
  code: string;
  codeVerifier: string;
  redirectUri: string;
  /** ID トークンの検証に使う値（OIDC のプロバイダーは必須）。 */
  nonce: string | null;
};

/** 認証結果から得た、プロバイダーのアカウント（#25・#27）。 */
export type SocialIdentity = {
  provider: Provider;
  /** プロバイダーのユーザー識別子（OIDC の sub・Amazon の user_id）。 */
  providerUserId: string;
  /** 取得できなければ null（LINE の未同意・未登録など）。 */
  email: string | null;
  /** 取得できなければ null（Amazon・未設定）。 */
  avatarUrl: string | null;
};

/**
 * リフレッシュトークンの有効期限（日。#28）。置き換えるたびに、新しいトークンはこの日数だけ有効にする
 * （使い続ける限りログインは続き、この日数使わなければログインし直す）。
 */
export const REFRESH_TOKEN_TTL_DAYS = 30;

/**
 * 置き換えた直後に、古いリフレッシュトークンを受け付ける時間（秒。#28）。
 * Web アプリの複数のタブが同時にリフレッシュしても、再使用とみなして系列を無効にしないため。
 * この時間を過ぎて使用済みのトークンが使われたら、盗まれたとみなして系列をすべて無効にする。
 */
export const REFRESH_TOKEN_REUSE_GRACE_SECONDS = 30;

/** 保存するメールアドレス・アバター URL の長さの上限（DB の列。#20）。超えたものは保存しない。 */
export const EMAIL_MAX_LENGTH = 255;
export const AVATAR_URL_MAX_LENGTH = 2048;

/** 上限を超える・空の値は null にする（DB の列に入らない値で、ログインを失敗させない）。 */
export function fitOrNull(value: string | null | undefined, maxLength: number): string | null {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}

/** 有効期限の日時。 */
export function refreshTokenExpiresAt(now: Date): Date {
  return new Date(now.getTime() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
}
