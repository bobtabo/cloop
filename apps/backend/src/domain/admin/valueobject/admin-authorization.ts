/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** 管理サイトの Google のログインの認可の結果。 */
export type AdminAuthorization = {
  code: string;
  codeVerifier: string;
  redirectUri: string;
  nonce: string;
};

/** Google で確かめた管理者の情報。 */
export type AdminIdentity = {
  /** Google が確かめたメールアドレス（確かめていなければ null）。 */
  email: string | null;
  /** Google のプロフィールの名前（取得できなければ null）。 */
  name: string | null;
  /** Google のプロフィールのアバター URL（取得できなければ null）。 */
  avatarUrl: string | null;
};
