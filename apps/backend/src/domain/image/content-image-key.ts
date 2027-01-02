/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// コンテンツ（お知らせ・利用規約・プライバシーポリシー）の本文の画像のキー、ランダムな ID で組み立てる
// 一時領域（uploads/admin/）・非公開の保存領域（contents/）・公開の場所（public/contents/）に分け、アイテムの画像とはパスを分ける

const ADMIN_UPLOAD_KEY = /^uploads\/admin\/[0-9a-f-]{36}\.jpg$/;
const CONTENT_KEY = /^contents\/[0-9a-f-]{36}\.jpg$/;

/**
 * 管理サイトからアップロードする一時領域（S3 のライフサイクルで一定期間後に消える）のキーを作ります。
 *
 * @param id - 画像の ID（UUID）
 * @returns 画像のキー
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export const adminUploadImageKey = (id: string): string => `uploads/admin/${id}.jpg`;

/**
 * 非公開の保存領域（保存を確定した本文の画像）のキーを作ります。
 *
 * @param id - 画像の ID（UUID）
 * @returns 画像のキー
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export const contentImageKey = (id: string): string => `contents/${id}.jpg`;

/**
 * 保存領域の画像を、公開中のコンテンツのために写す公開の場所のキーを返します。
 *
 * @param key - 保存領域のキー
 * @returns 公開の場所のキー
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export const publicContentImageKey = (key: string): string => `public/${key}`;

/**
 * 管理サイトからアップロードした一時領域のキーかを返します。
 *
 * @param key - 画像のキー
 * @returns 一時領域のキーなら true
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export const isAdminUploadKey = (key: string): boolean => ADMIN_UPLOAD_KEY.test(key);

/**
 * 本文の画像の保存領域のキーかを返します。
 *
 * @param key - 画像のキー
 * @returns 保存領域のキーなら true
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export const isContentImageKey = (key: string): boolean => CONTENT_KEY.test(key);
