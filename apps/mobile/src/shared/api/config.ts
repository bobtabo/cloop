/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * ローカルのバックエンド（pnpm backend）の API。
 * iOS のシミュレーターからだけ届く。
 */
const LOCAL_API_BASE_URL = 'http://localhost:8787/api';

/**
 * API の URL（末尾の `/api` まで）。
 * 環境変数 EXPO_PUBLIC_API_BASE_URL で決める。
 * 実機からローカルの環境につなぐときは、ngrok の HTTPS の URL を入れる（README を参照）。
 * 値はアプリの JavaScript に埋め込まれる（秘密の値は入れない）。
 */
export const apiBaseUrl: string = process.env.EXPO_PUBLIC_API_BASE_URL || LOCAL_API_BASE_URL;

const LOCAL_WEB_BASE_URL = 'http://localhost:3000';

/**
 * Web アプリの URL（利用規約・プライバシーポリシーをアプリ内のブラウザで開くため）。
 * 環境変数 EXPO_PUBLIC_WEB_BASE_URL で決める。
 * 省略するとホストの Web アプリ（http://localhost:3000）。
 */
export const webBaseUrl: string = (process.env.EXPO_PUBLIC_WEB_BASE_URL || LOCAL_WEB_BASE_URL).replace(/\/+$/, '');

/**
 * ngrok の URL かを判定します。
 *
 * @param url - URL
 * @returns ngrok の URL なら true
 */
export const isNgrokUrl = (url: string): boolean => {
  try {
    return /(^|\.)ngrok(-free)?\.(app|dev|io)$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
};

/**
 * API を呼ぶ fetch を作ります。
 * ngrok の URL のときは、無料プランの警告ページを挟まないよう、`ngrok-skip-browser-warning` を付けます（infra/docker/README.md）。
 * それ以外は、そのままの fetch です。
 *
 * @param baseUrl - API の接続先
 * @param fetchImpl - 元の fetch
 * @returns API を呼ぶ fetch
 */
export function createApiFetch(baseUrl: string, fetchImpl: typeof globalThis.fetch = globalThis.fetch) {
  if (!isNgrokUrl(baseUrl)) return (input: RequestInfo | URL, init?: RequestInit) => fetchImpl(input, init);
  return (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    request.headers.set('ngrok-skip-browser-warning', '1');
    return fetchImpl(request);
  };
}
