/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 冪等キーを作ります（#33）。
 * アイテム・着用履歴の登録では、操作ごとに 1 つ作り、再試行でも同じキーを送ります。
 * `crypto.randomUUID` がない実行環境（React Native など）では、`crypto.getRandomValues` で UUID v4 を作ります。
 *
 * @returns 冪等キー（UUID v4）
 */
export function createIdempotencyKey(): string {
  // DOM の型が無い実行環境（Node.js のバックエンド）でも使えるよう、使う関数だけの型にする
  const cryptoApi = (
    globalThis as {
      crypto?: { randomUUID?: () => string; getRandomValues?: <T extends Uint8Array>(array: T) => T };
    }
  ).crypto;
  if (cryptoApi?.randomUUID) {
    return cryptoApi.randomUUID();
  }
  if (!cryptoApi?.getRandomValues) {
    throw new Error('乱数を作れない実行環境です。crypto.getRandomValues を用意してください（Expo なら expo-crypto）。');
  }
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** 冪等キーのヘッダー名。 */
export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';
