// 画像のキー（#24）。ユーザー ID とランダムな ID で組み立て、ユーザーのファイル名を使わない。
// ユーザー ID を先頭に置き、退会時にユーザー単位で削除できるようにする。

/** アップロードを受け付ける画像の形式。クライアントで JPEG に変換してから送る（#24）。 */
export const UPLOAD_CONTENT_TYPES = ['image/jpeg'] as const;
export type UploadContentType = (typeof UPLOAD_CONTENT_TYPES)[number];

export const isUploadContentType = (value: string): value is UploadContentType =>
  UPLOAD_CONTENT_TYPES.includes(value as UploadContentType);

/** 一時領域（アップロード直後。S3 のライフサイクルで一定期間後に消える）。 */
export const uploadImageKey = (userId: number, id: string): string => `uploads/${userId}/${id}.jpg`;

/** 保存領域（登録を確定した画像）。 */
export const itemImageKey = (userId: number, id: string): string => `items/${userId}/${id}.jpg`;

/** ユーザーの画像のキーの接頭辞（退会時の削除に使う。#30）。 */
export const userImagePrefixes = (userId: number): string[] => [`uploads/${userId}/`, `items/${userId}/`];

const UPLOAD_KEY = /^uploads\/(\d+)\/[0-9a-f-]{36}\.jpg$/;

/** そのユーザーの一時領域のキーか（ほかのユーザーのキー・形の違うキーは受け付けない）。 */
export function isUploadKeyOf(userId: number, key: string): boolean {
  const match = UPLOAD_KEY.exec(key);
  return match !== null && Number(match[1]) === userId;
}

const ITEM_KEY = /^items\/(\d+)\/[0-9a-f-]{36}\.jpg$/;

/** そのユーザーの保存領域のキーか。 */
export function isItemImageKeyOf(userId: number, key: string): boolean {
  const match = ITEM_KEY.exec(key);
  return match !== null && Number(match[1]) === userId;
}
