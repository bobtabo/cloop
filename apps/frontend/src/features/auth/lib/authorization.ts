/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import { Provider } from '@cloop/shared';

import { codeChallengeOf, randomToken } from './pkce';
import { PROVIDER_CONFIGS } from './providers';

/**
 * 認可画面を開く目的（ログイン・プロバイダーの追加・退会の再認証）。
 * 戻ったときの検証にも使います。
 */
const PURPOSES = ['login', 'link', 'withdraw'] as const;

/** 認可画面を開く目的。 */
export type AuthorizationPurpose = (typeof PURPOSES)[number];

/** 認可画面から戻るまで覚えておく値（タブを閉じたら消えるよう sessionStorage に置きます）。 */
export type PendingAuthorization = {
  purpose: AuthorizationPurpose;
  provider: Provider;
  state: string;
  codeVerifier: string;
  nonce: string | null;
  redirectUri: string;
  /** キャンセル・失敗のときに戻る画面。 */
  returnTo: string;
};

/** バックエンドに送る、ソーシャルログインの認可の結果。 */
export type SocialAuthorization = components['schemas']['SocialAuthorization'];

/** 認可画面から戻ったときの結果。 */
export type AuthorizationResult =
  | { type: 'authorized'; pending: PendingAuthorization; authorization: SocialAuthorization }
  | { type: 'cancelled'; pending: PendingAuthorization }
  | { type: 'failed'; pending: PendingAuthorization | null };

const STORAGE_KEY = 'cloop.pending-authorization';

/** 認可画面から戻る URL のパス。 */
export const CALLBACK_PATH = '/auth/callback';

/**
 * 認可画面の URL を作り、戻ったときに確かめる値を覚えておきます（#25、state・PKCE・OIDC では nonce）。
 *
 * @param provider - プロバイダー
 * @param purpose - 目的
 * @param returnTo - キャンセル・失敗のときに戻る画面
 * @returns 認可画面の URL
 */
export async function beginAuthorization(
  provider: Provider,
  purpose: AuthorizationPurpose,
  returnTo: string,
): Promise<string> {
  const config = PROVIDER_CONFIGS[provider];
  const pending: PendingAuthorization = {
    purpose,
    provider,
    state: randomToken(),
    codeVerifier: randomToken(48),
    nonce: config.oidc ? randomToken() : null,
    redirectUri: `${window.location.origin}${CALLBACK_PATH}`,
    returnTo,
  };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
  const url = new URL(config.authorizeUrl);
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: pending.redirectUri,
    scope: config.scope,
    state: pending.state,
    code_challenge: await codeChallengeOf(pending.codeVerifier),
    code_challenge_method: 'S256',
    ...(pending.nonce ? { nonce: pending.nonce } : {}),
  }).toString();
  return url.toString();
}

/**
 * 覚えておいた値を取り出して消します（同じ値を 2 回使わないように）。
 *
 * @returns 覚えておいた値（なければ null）
 */
function takePending(): PendingAuthorization | null {
  const text = sessionStorage.getItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
  if (!text) return null;
  try {
    const value: unknown = JSON.parse(text);
    return isPendingAuthorization(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * 覚えておいた値の形を確かめます（形が違えば使わず、失敗にします）。
 *
 * @param value - 読み込んだ値
 * @returns 形が正しければ true
 */
function isPendingAuthorization(value: unknown): value is PendingAuthorization {
  if (typeof value !== 'object' || value === null) return false;
  const pending = value as Record<string, unknown>;
  /**
   * 項目が、空でない文字列かを返します。
   *
   * @param key - 項目の名前
   * @returns 空でない文字列なら true
   */
  const isText = (key: string) => typeof pending[key] === 'string' && pending[key] !== '';
  return (
    PURPOSES.includes(pending.purpose as AuthorizationPurpose) &&
    Provider.is(pending.provider) &&
    isText('state') &&
    isText('codeVerifier') &&
    isText('redirectUri') &&
    isText('returnTo') &&
    (pending.nonce === null || isText('nonce'))
  );
}

/**
 * 認可画面から戻った URL のクエリを、覚えておいた値と照らし合わせます。
 * state が一致しないとき・覚えておいた値がないときは、不正な応答として失敗にします（#25）。
 * ユーザーがキャンセルしたとき（access_denied）は、エラーにせずに元の画面へ戻せるようにします。
 *
 * @param search - 戻った URL のクエリ
 * @returns 結果
 */
export function completeAuthorization(search: URLSearchParams): AuthorizationResult {
  const pending = takePending();
  if (!pending || search.get('state') !== pending.state) return { type: 'failed', pending: null };
  const error = search.get('error');
  if (error === 'access_denied') return { type: 'cancelled', pending };
  const code = search.get('code');
  if (error || !code) return { type: 'failed', pending };
  return {
    type: 'authorized',
    pending,
    authorization: {
      provider: pending.provider,
      platform: 'web',
      code,
      code_verifier: pending.codeVerifier,
      redirect_uri: pending.redirectUri,
      ...(pending.nonce ? { nonce: pending.nonce } : {}),
    },
  };
}
