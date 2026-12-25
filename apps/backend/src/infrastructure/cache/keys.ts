/**
 * キャッシュのキー（#23）。「用途:識別子」の形にし、ユーザーに紐づくキーは「用途:ユーザー ID:...」にする。
 * ユーザーに紐づく用途は USER_KEY_PURPOSES に足す（退会時に、ここの用途のキーを削除する。#30）。
 */
export const USER_KEY_PURPOSES = ['idempotency', 'rate-limit', 'job'] as const;
export type UserKeyPurpose = (typeof USER_KEY_PURPOSES)[number];

/** ユーザーに紐づくキー。ユーザー ID はログイン中のユーザー ID だけを渡す（リクエストの値を使わない。#23・#29）。 */
export function userKey(purpose: UserKeyPurpose, userId: number, ...parts: (string | number)[]): string {
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error(`ユーザー ID が正しくありません: ${userId}`);
  }
  return [purpose, userId, ...parts].join(':');
}
