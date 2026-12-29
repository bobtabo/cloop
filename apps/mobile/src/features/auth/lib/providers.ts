/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** クライアントの種類（その環境の cloop のクライアント ID をバックエンドが選ぶため）。 */
export type NativePlatform = 'ios' | 'android';

/** プロバイダーごとの認可画面の設定。 */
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
  /** その環境の cloop のスマホアプリのクライアント ID（未設定なら空文字、ボタンを押せなくします）。 */
  clientId: string;
  /** 認可画面からアプリへ戻るリダイレクト URI。 */
  redirectUri: string;
};

/** いま動いている OS。 */
export const platform: NativePlatform = Platform.OS === 'ios' ? 'ios' : 'android';

/** アプリのスキームで戻るリダイレクト URI（LINE・Amazon の既定）。 */
export const APP_REDIRECT_URI = 'cloop://auth/callback';

// EXPO_PUBLIC_ の値はビルドのときに埋め込まれるため、process.env を項目ごとにそのまま書きます
const GOOGLE_CLIENT_ID =
  (platform === 'ios'
    ? process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
    : process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID) ?? '';
const LINE_CHANNEL_ID = process.env.EXPO_PUBLIC_LINE_CHANNEL_ID ?? '';
const AMAZON_CLIENT_ID = process.env.EXPO_PUBLIC_AMAZON_CLIENT_ID ?? '';
const AUTH_REDIRECT_URI = process.env.EXPO_PUBLIC_AUTH_REDIRECT_URI || APP_REDIRECT_URI;
// Android のパッケージ名（app.json の android.package）
const ANDROID_PACKAGE = Constants.expoConfig?.android?.package ?? '';

/**
 * Google のスマホ用のクライアントで使う、クライアント ID を逆にしたスキームのリダイレクト URI を返します。
 *
 * @param clientId - Google のクライアント ID（例: 123-abc.apps.googleusercontent.com）
 * @returns リダイレクト URI（例: com.googleusercontent.apps.123-abc:/oauthredirect）。
 * クライアント ID が無ければ空文字
 */
export function googleRedirectUriOf(clientId: string): string {
  if (!clientId) return '';
  return `${clientId.split('.').reverse().join('.')}:/oauthredirect`;
}

/**
 * Google の認可画面から戻るリダイレクト URI を返します。
 * iOS はクライアント ID を逆にしたスキームで戻ります。
 * Android はパッケージ名のスキームで戻ります（Google の Android 用のクライアントで、カスタム URI スキームを有効にしておきます）。
 *
 * @param os - いま動いている OS
 * @param clientId - その OS のクライアント ID
 * @param androidPackage - Android のパッケージ名
 * @returns リダイレクト URI（使えなければ空文字、ボタンを押せなくします）
 */
export function googleRedirectUriFor(os: NativePlatform, clientId: string, androidPackage: string): string {
  if (os === 'ios') return googleRedirectUriOf(clientId);
  return clientId && androidPackage ? `${androidPackage}:/oauthredirect` : '';
}

/** プロバイダーごとの認可画面の設定。 */
export const PROVIDER_CONFIGS: Readonly<Record<Provider, ProviderConfig>> = {
  google: {
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    scope: 'openid email profile',
    oidc: true,
    clientId: GOOGLE_CLIENT_ID,
    redirectUri: googleRedirectUriFor(platform, GOOGLE_CLIENT_ID, ANDROID_PACKAGE),
  },
  line: {
    authorizeUrl: 'https://access.line.me/oauth2/v2.1/authorize',
    scope: 'openid profile',
    oidc: true,
    clientId: LINE_CHANNEL_ID,
    redirectUri: AUTH_REDIRECT_URI,
  },
  amazon: {
    authorizeUrl: 'https://www.amazon.com/ap/oa',
    scope: 'profile',
    oidc: false,
    clientId: AMAZON_CLIENT_ID,
    redirectUri: AUTH_REDIRECT_URI,
  },
};

/**
 * プロバイダーのクライアント ID が設定されているかを返します。
 *
 * @param provider - プロバイダー
 * @returns 使えるなら true
 */
export const isProviderAvailable = (provider: Provider): boolean =>
  PROVIDER_CONFIGS[provider].clientId !== '' && PROVIDER_CONFIGS[provider].redirectUri !== '';
