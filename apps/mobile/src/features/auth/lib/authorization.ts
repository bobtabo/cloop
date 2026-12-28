/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { Provider } from '@cloop/shared';
import * as WebBrowser from 'expo-web-browser';

import { codeChallengeOf, randomToken } from './pkce';
import { isProviderAvailable, PROVIDER_CONFIGS, platform } from './providers';

/** ソーシャルログインの認可の結果（ログイン・プロバイダーの追加・退会の再認証で API に送る）。 */
export type SocialAuthorization = components['schemas']['SocialAuthorization'];

/** 認可画面から戻ってきた結果。 */
export type AuthorizationResult =
  { type: 'authorized'; authorization: SocialAuthorization } | { type: 'cancelled' } | { type: 'failed' };

/** 認可画面を開くときに作った値（戻ってきた値を確かめるため）。 */
export type PendingAuthorization = {
  provider: Provider;
  state: string;
  codeVerifier: string;
  nonce: string | null;
  redirectUri: string;
};

/**
 * 認可画面の URL を作ります（認可コードフロー + PKCE、OIDC では nonce も付ける）。
 *
 * @param pending - 認可画面を開くときに作った値
 * @returns 認可画面の URL
 */
export async function authorizeUrlOf(pending: PendingAuthorization): Promise<string> {
  const config = PROVIDER_CONFIGS[pending.provider];
  const params: Record<string, string> = {
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: pending.redirectUri,
    scope: config.scope,
    state: pending.state,
    code_challenge: await codeChallengeOf(pending.codeVerifier),
    code_challenge_method: 'S256',
    ...(pending.nonce ? { nonce: pending.nonce } : {}),
  };
  // React Native の URL は search を書き換えられないため、クエリを組み立てる
  const query = Object.entries(params)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
  return `${config.authorizeUrl}?${query}`;
}

/**
 * リダイレクト URI のクエリを取り出します。
 *
 * @param url - 戻ってきた URL
 * @returns クエリの値
 */
export function queryOf(url: string): Record<string, string> {
  const start = url.indexOf('?');
  if (start < 0) return {};
  const end = url.indexOf('#', start);
  const query = url.slice(start + 1, end < 0 ? undefined : end);
  const values: Record<string, string> = {};
  for (const pair of query.split('&')) {
    if (!pair) continue;
    // 値の中の「=」で切らないよう、最初の「=」だけで分ける
    const separator = pair.indexOf('=');
    const key = separator < 0 ? pair : pair.slice(0, separator);
    const value = separator < 0 ? '' : pair.slice(separator + 1);
    values[decodeURIComponent(key.replace(/\+/g, ' '))] = decodeURIComponent(value.replace(/\+/g, ' '));
  }
  return values;
}

/**
 * 戻ってきた URL を確かめ、API に送る認可の結果にします。
 * state が一致しなければ失敗にします。
 *
 * @param pending - 認可画面を開くときに作った値
 * @param url - 戻ってきた URL
 * @returns 認可の結果
 */
export function completeAuthorization(pending: PendingAuthorization, url: string): AuthorizationResult {
  const query = queryOf(url);
  if (query.state !== pending.state) return { type: 'failed' };
  if (query.error === 'access_denied') return { type: 'cancelled' };
  if (query.error || !query.code) return { type: 'failed' };
  return {
    type: 'authorized',
    authorization: {
      provider: pending.provider,
      platform,
      code: query.code,
      code_verifier: pending.codeVerifier,
      redirect_uri: pending.redirectUri,
      ...(pending.nonce ? { nonce: pending.nonce } : {}),
    },
  };
}

/**
 * OS のブラウザー（認証セッション）でプロバイダーの認可画面を開き、アプリへ戻るのを待ちます（WebView は使わない）。
 *
 * @param provider - プロバイダー
 * @returns 認可の結果（閉じたら cancelled）
 */
export async function authorize(provider: Provider): Promise<AuthorizationResult> {
  // この環境でクライアント ID が設定されていないプロバイダーは、認可画面を開けない
  if (!isProviderAvailable(provider)) return { type: 'failed' };
  const config = PROVIDER_CONFIGS[provider];
  const pending: PendingAuthorization = {
    provider,
    state: randomToken(),
    codeVerifier: randomToken(48),
    nonce: config.oidc ? randomToken() : null,
    redirectUri: config.redirectUri,
  };
  const result = await WebBrowser.openAuthSessionAsync(await authorizeUrlOf(pending), pending.redirectUri);
  if (result.type !== 'success') return { type: 'cancelled' };
  return completeAuthorization(pending, result.url);
}
