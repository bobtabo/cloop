/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

/** ソーシャルログインのプロバイダーの、Web アプリの設定。 */
export type ProviderConfig = {
  /** 認可画面の URL。 */
  authorizeUrl: string;
  /** 要求するスコープ。 */
  scope: string;
  /**
   * OIDC（ID トークンを使う）なら true。
   * nonce を付けます。
   */
  oidc: boolean;
  /** その環境の cloop の Web のクライアント ID（未設定なら空文字、ボタンを押せなくします）。 */
  clientId: string;
};

// NEXT_PUBLIC_ の値はビルドのときに埋め込まれるため、process.env を項目ごとにそのまま書きます
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
const LINE_CHANNEL_ID = process.env.NEXT_PUBLIC_LINE_CHANNEL_ID ?? '';
const AMAZON_CLIENT_ID = process.env.NEXT_PUBLIC_AMAZON_CLIENT_ID ?? '';

/** プロバイダーごとの設定（#25、どれも認可コードフローに PKCE を加えて使います）。 */
export const PROVIDER_CONFIGS: Readonly<Record<Provider, ProviderConfig>> = {
  google: {
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    scope: 'openid email profile',
    oidc: true,
    clientId: GOOGLE_CLIENT_ID,
  },
  line: {
    authorizeUrl: 'https://access.line.me/oauth2/v2.1/authorize',
    scope: 'openid profile',
    oidc: true,
    clientId: LINE_CHANNEL_ID,
  },
  amazon: {
    authorizeUrl: 'https://www.amazon.com/ap/oa',
    scope: 'profile',
    oidc: false,
    clientId: AMAZON_CLIENT_ID,
  },
};

/**
 * プロバイダーが使えるか（その環境のクライアント ID が設定されているか）を判定します。
 *
 * @param provider - プロバイダー
 * @returns 使えるなら true
 */
export const isProviderAvailable = (provider: Provider): boolean => PROVIDER_CONFIGS[provider].clientId !== '';
