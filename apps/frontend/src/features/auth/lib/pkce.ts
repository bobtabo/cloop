/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * ランダムな値（base64url）を作ります。
 *
 * @param bytes - バイト数
 * @returns ランダムな値
 * @author satoshi.nagashiba@gmail.com
 */
export function randomToken(bytes = 32): string {
  const values = new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return toBase64Url(values);
}

/**
 * PKCE の code_challenge（S256）を作ります。
 *
 * @param verifier - PKCE の code_verifier
 * @returns code_challenge
 * @author satoshi.nagashiba@gmail.com
 */
export async function codeChallengeOf(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return toBase64Url(new Uint8Array(digest));
}

/**
 * バイト列を base64url にします。
 *
 * @param bytes - バイト列
 * @returns base64url の文字列
 */
function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
