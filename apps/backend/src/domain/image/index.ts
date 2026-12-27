/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// 画像のキー（#24）。ユーザー ID とランダムな ID で組み立て、ユーザーのファイル名を使わない。
// ユーザー ID を先頭に置き、退会時にユーザー単位で削除できるようにする。

/** アップロードを受け付ける画像の形式。クライアントで JPEG に変換してから送る（#24）。 */
export const UPLOAD_CONTENT_TYPES = ['image/jpeg'] as const;
export type UploadContentType = (typeof UPLOAD_CONTENT_TYPES)[number];

/**
 * アップロードを受け付ける形式かを判定します。
 *
 * @param value - Content-Type
 * @returns 受け付ける形式なら true
 */
export const isUploadContentType = (value: string): value is UploadContentType =>
  UPLOAD_CONTENT_TYPES.includes(value as UploadContentType);

/**
 * 一時領域（アップロード直後。S3 のライフサイクルで一定期間後に消える）のキーを作ります。
 *
 * @param userId - ユーザー ID
 * @param id - 画像の ID（UUID）
 * @returns 画像のキー
 */
export const uploadImageKey = (userId: number, id: string): string => `uploads/${userId}/${id}.jpg`;

/**
 * 保存領域（登録を確定した画像）のキーを作ります。
 *
 * @param userId - ユーザー ID
 * @param id - 画像の ID（UUID）
 * @returns 画像のキー
 */
export const itemImageKey = (userId: number, id: string): string => `items/${userId}/${id}.jpg`;

/**
 * ユーザーの画像のキーの接頭辞を返します（退会時の削除に使います。#30）。
 *
 * @param userId - ユーザー ID
 * @returns キーの接頭辞の一覧
 */
export const userImagePrefixes = (userId: number): string[] => [`uploads/${userId}/`, `items/${userId}/`];

const UPLOAD_KEY = /^uploads\/(\d+)\/[0-9a-f-]{36}\.jpg$/;

/**
 * そのユーザーの一時領域のキーかを判定します（ほかのユーザーのキー・形の違うキーは受け付けません）。
 *
 * @param userId - ユーザー ID
 * @param key - 画像のキー
 * @returns そのユーザーの一時領域のキーなら true
 */
export function isUploadKeyOf(userId: number, key: string): boolean {
  const match = UPLOAD_KEY.exec(key);
  return match !== null && Number(match[1]) === userId;
}

const ITEM_KEY = /^items\/(\d+)\/[0-9a-f-]{36}\.jpg$/;

/**
 * そのユーザーの保存領域のキーかを判定します。
 *
 * @param userId - ユーザー ID
 * @param key - 画像のキー
 * @returns そのユーザーの保存領域のキーなら true
 */
export function isItemImageKeyOf(userId: number, key: string): boolean {
  const match = ITEM_KEY.exec(key);
  return match !== null && Number(match[1]) === userId;
}
