/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

/** 署名付き URL（POST）。 */
export type Upload = components['schemas']['Upload'];

/**
 * 画像を、署名付き URL（POST）でストレージの一時領域に送ります（#24）。
 * 署名・ポリシーなどの項目を先に並べ、ファイルは最後に付けます（S3 の決まり）。
 * ログイン状態は送りません。
 *
 * @param upload - 署名付き URL
 * @param image - 送る画像（JPEG）
 * @returns 送れたら true
 */
export async function uploadImage(upload: Upload, image: Blob): Promise<boolean> {
  const form = new FormData();
  for (const [name, value] of Object.entries(upload.fields)) form.append(name, value);
  form.append('file', image, 'image.jpg');
  const response = await fetch(upload.url, { method: 'POST', body: form, credentials: 'omit' });
  return response.ok;
}
