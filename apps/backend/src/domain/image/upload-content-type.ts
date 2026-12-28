/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * アップロードを受け付ける画像の形式。
 * クライアントで JPEG に変換してから送る（#24）。
 */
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
