/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

/** 認証結果から得た、プロバイダーのアカウント。 */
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
 * 保存するメールアドレス・アバター URL の長さの上限（DB の列）。
 * 超えたものは保存しない。
 */
export const EMAIL_MAX_LENGTH = 255;
export const AVATAR_URL_MAX_LENGTH = 2048;

/**
 * 上限を超える・空の値を null にします（DB の列に入らない値で、ログインを失敗させないためです）。
 *
 * @param value - プロバイダーから受け取った値
 * @param maxLength - 列の長さ
 * @returns 列に入る値。
 * 入らなければ null
 */
export function fitOrNull(value: string | null | undefined, maxLength: number): string | null {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}
