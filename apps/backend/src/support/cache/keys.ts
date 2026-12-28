/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * キャッシュのキー（#23）。
 * 「用途:識別子」の形にし、ユーザーに紐づくキーは「用途:ユーザー ID:...」にする。
 * ユーザーに紐づく用途は USER_KEY_PURPOSES に足す（退会時に、ここの用途のキーを削除する、#30）。
 */
export const USER_KEY_PURPOSES = ['idempotency', 'rate-limit', 'job', 'session', 'suggestion'] as const;
export type UserKeyPurpose = (typeof USER_KEY_PURPOSES)[number];

/**
 * ユーザーに紐づくキーを作ります。
 * ユーザー ID は、ログイン中のユーザー ID だけを渡します（リクエストの値を使いません、#23・#29）。
 * ただし、ログイン状態（session）は、アプリが送ったユーザー ID と JWT の組で探します（組が一致しなければ見つかりません）。
 *
 * @param purpose - キーの用途
 * @param userId - ユーザー ID
 * @param parts - キーの残りの部分
 * @returns キー
 */
export function userKey(purpose: UserKeyPurpose, userId: number, ...parts: (string | number)[]): string {
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error(`ユーザー ID が正しくありません: ${userId}`);
  }
  return [purpose, userId, ...parts].join(':');
}
