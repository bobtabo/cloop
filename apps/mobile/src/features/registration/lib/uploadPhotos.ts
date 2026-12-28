/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, describeApiError, type ErrorDescription, networkError } from '@cloop/api';

import type { useApi } from '@/features/auth';

import type { RegistrationPhoto } from '../types';
import { toJpeg } from './jpeg';
import { uploadImage } from './upload';

/** 送った画像のキー（撮影・選択した画像と同じ順）。 */
export type Uploaded = { photoIds: string[]; keys: string[] };

const IMAGE_UNREADABLE = '画像を読み込めませんでした。別の画像を選んでください。';

/**
 * 画像を JPEG にして一時領域に送り、画像のキーを返します。
 *
 * @param api - API のクライアント
 * @param targets - 送る画像
 * @param onSending - JPEG にし終えて、送り始めるときの処理
 * @returns 送った画像のキー、または失敗
 * @author satoshi.nagashiba@gmail.com
 */
export async function uploadPhotos(
  api: ReturnType<typeof useApi>,
  targets: readonly RegistrationPhoto[],
  onSending: () => void,
): Promise<{ ok: true; uploaded: Uploaded } | { ok: false; error: ErrorDescription }> {
  const jpegs: string[] = [];
  try {
    // 大きな画像をまとめて展開しないよう、1 枚ずつ変換する（端末のメモリーのため）
    for (const photo of targets) jpegs.push(await toJpeg(photo));
  } catch {
    return { ok: false, error: { message: IMAGE_UNREADABLE, action: 'reselectImage' } };
  }
  onSending();
  const response = await api.POST('/uploads/store', {
    body: { files: jpegs.map(() => ({ content_type: 'image/jpeg' })) },
  });
  if (!response.data) return { ok: false, error: describeApiError(apiErrorOf(response)) };
  const targetsOf = response.data.data;
  const sent = await Promise.all(targetsOf.map((target, index) => uploadImage(target, jpegs[index]!)));
  if (sent.some((ok) => !ok)) return { ok: false, error: describeApiError(networkError()) };
  return {
    ok: true,
    uploaded: { photoIds: targets.map((photo) => photo.id), keys: targetsOf.map((target) => target.image_key) },
  };
}
