/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import * as Crypto from 'expo-crypto';

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/**
 * バイト列を、パディングなしの base64url にします。
 *
 * @param bytes - バイト列
 * @returns base64url の文字列
 */
export function toBase64Url(bytes: Uint8Array): string {
  let text = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const [a = 0, b = 0, c = 0] = [bytes[index], bytes[index + 1], bytes[index + 2]];
    const chunk = (a << 16) | (b << 8) | c;
    const length = Math.min(3, bytes.length - index) + 1;
    for (let position = 0; position < length; position++) {
      text += BASE64_CHARS[(chunk >> (18 - position * 6)) & 63];
    }
  }
  return text;
}

/**
 * 推測できないランダムな値（state・PKCE の値・nonce）を作ります。
 *
 * @param bytes - 元にするランダムなバイトの数
 * @returns base64url の文字列
 */
export function randomToken(bytes = 32): string {
  return toBase64Url(Crypto.getRandomBytes(bytes));
}

/**
 * PKCE の code_challenge（code_verifier の SHA-256 を base64url にしたもの）を作ります。
 *
 * @param verifier - code_verifier
 * @returns code_challenge
 */
export async function codeChallengeOf(verifier: string): Promise<string> {
  const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
    encoding: Crypto.CryptoEncoding.BASE64,
  });
  return digest.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
