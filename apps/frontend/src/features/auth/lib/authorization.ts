/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AuthorizationResult, PendingAuthorization } from '../types/authorization';
import { codeChallengeOf, randomToken } from './pkce';

/** Google の認可画面。 */
const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';

/** 認可画面へ移る前の値の置き場所（タブを閉じたら消える sessionStorage）。 */
const STORAGE_KEY = 'cloop-admin.pending-authorization';

/** Google の認可画面から戻る画面のパス。 */
export const CALLBACK_PATH = '/auth/callback';

/** Google の Web のクライアント ID（公開してよい値、シークレットはバックエンドだけが持つ）。 */
export const GOOGLE_CLIENT_ID: string = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

/**
 * Google の認可画面の URL を作ります。
 * PKCE・state・nonce を作り、戻ってきたときに確かめるため sessionStorage に置きます。
 *
 * @returns 認可画面の URL
 * @author satoshi.nagashiba@gmail.com
 */
export async function beginAuthorization(): Promise<string> {
  const pending: PendingAuthorization = {
    state: randomToken(),
    codeVerifier: randomToken(48),
    nonce: randomToken(),
    redirectUri: `${window.location.origin}${CALLBACK_PATH}`,
  };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: pending.redirectUri,
    scope: 'openid email profile',
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: await codeChallengeOf(pending.codeVerifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return url.toString();
}

/**
 * Google の認可画面から戻ってきた URL の値を確かめ、ログインの API の本文にします。
 * 覚えておいた値は 1 回しか使えないよう、読んだら消します。
 *
 * @param search - 戻ってきた URL のクエリ
 * @returns 認可の結果
 * @author satoshi.nagashiba@gmail.com
 */
export function completeAuthorization(search: URLSearchParams): AuthorizationResult {
  const pending = takePending();
  if (!pending || search.get('state') !== pending.state) return { type: 'failed' };
  const error = search.get('error');
  if (error === 'access_denied') return { type: 'cancelled' };
  const code = search.get('code');
  if (error || !code) return { type: 'failed' };
  return {
    type: 'authorized',
    authorization: {
      code,
      code_verifier: pending.codeVerifier,
      redirect_uri: pending.redirectUri,
      nonce: pending.nonce,
    },
  };
}

/**
 * 覚えておいた値を読み、消します。
 *
 * @returns 覚えておいた値。
 * 無い・形が違えば null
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
 * 覚えておいた値の形を確かめます。
 *
 * @param value - 読んだ値
 * @returns 形が合えば true
 */
function isPendingAuthorization(value: unknown): value is PendingAuthorization {
  if (typeof value !== 'object' || value === null) return false;
  const pending = value as Record<string, unknown>;
  return ['state', 'codeVerifier', 'nonce', 'redirectUri'].every(
    (key) => typeof pending[key] === 'string' && pending[key] !== '',
  );
}
