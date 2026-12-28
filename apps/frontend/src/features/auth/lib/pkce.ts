/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 推測できない文字列（URL に使える Base64）を作ります。
 * state・nonce・PKCE の code_verifier に使います。
 *
 * @param bytes - 乱数のバイト数
 * @returns 文字列
 */
export function randomToken(bytes = 32): string {
  const values = new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return toBase64Url(values);
}

/**
 * PKCE の code_challenge（S256、code_verifier の SHA-256 を URL に使える Base64 にしたもの）を作ります。
 *
 * @param verifier - code_verifier
 * @returns code_challenge
 */
export async function codeChallengeOf(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return toBase64Url(new Uint8Array(digest));
}

/**
 * バイト列を、URL に使える Base64（パディングなし）にします。
 *
 * @param bytes - バイト列
 * @returns 文字列
 */
function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
