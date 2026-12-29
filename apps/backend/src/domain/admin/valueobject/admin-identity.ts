/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/** Google で確かめた管理サイトのアカウントの情報。 */
export type AdminIdentity = {
  /** Google の利用者 ID（ID トークンの sub）。 */
  googleUserId: string;
  /** Google が確かめたメールアドレス（確かめていなければ null）。 */
  email: string | null;
  /** Google のプロフィールの名前（取得できなければ null）。 */
  name: string | null;
  /** Google のプロフィールのアバター URL（取得できなければ null）。 */
  avatarUrl: string | null;
};
