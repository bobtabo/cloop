/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, describeApiError, type ErrorDescription, jobErrorMessages, networkError } from '@cloop/api';

import type { useApi } from '@/features/auth';
import { waitForJob } from '@/shared/lib/job';

import type { DetectedItem, SelectedImage } from '../types';
import { toJpeg } from './jpeg';
import { uploadImage } from './upload';

/** API のクライアント */
type Api = ReturnType<typeof useApi>;

const IMAGE_UNREADABLE = '画像を読み込めませんでした。別の画像を選んでください。';

/**
 * 画像を JPEG にして一時領域に送り、画像のキーを返します。
 *
 * @param api - API のクライアント
 * @param images - 選んだ画像
 * @returns 画像のキー、または失敗
 * @author satoshi.nagashiba@gmail.com
 */
export async function uploadImages(
  api: Api,
  images: readonly SelectedImage[],
): Promise<{ ok: true; keys: string[] } | { ok: false; error: ErrorDescription }> {
  const jpegs: Blob[] = [];
  try {
    // 大きな画像をまとめて展開しないよう、1 枚ずつ変換する（スマートフォンのメモリーのため）
    for (const image of images) jpegs.push(await toJpeg(image.file));
  } catch {
    return { ok: false, error: { message: IMAGE_UNREADABLE, action: 'reselectImage' } };
  }
  const response = await api.POST('/uploads/store', {
    body: { files: jpegs.map(() => ({ content_type: 'image/jpeg' })) },
  });
  if (!response.data) return { ok: false, error: describeApiError(apiErrorOf(response)) };
  const uploads = response.data.data;
  const sent = await Promise.all(uploads.map((target, index) => uploadImage(target, jpegs[index]!)));
  if (sent.some((ok) => !ok)) return { ok: false, error: describeApiError(networkError()) };
  return { ok: true, keys: uploads.map((target) => target.image_key) };
}

/**
 * 解析のジョブを登録し、完了するまで待ちます。
 *
 * @param api - API のクライアント
 * @param keys - 一時領域の画像のキー
 * @param isActive - 問い合わせを続けるか（画面を離れたら false）
 * @returns 検出したアイテム、または失敗（画面を離れたときの error は null）
 * @author satoshi.nagashiba@gmail.com
 */
export async function analyzeImages(
  api: Api,
  keys: string[],
  isActive: () => boolean,
): Promise<{ ok: true; items: DetectedItem[] } | { ok: false; error: ErrorDescription | null }> {
  const accepted = await api.POST('/item-analyses/store', { body: { image_keys: keys } });
  if (!accepted.data) return { ok: false, error: describeApiError(apiErrorOf(accepted)) };
  const outcome = await waitForJob(api, accepted.data.job_id, isActive, jobErrorMessages.analysis_failed);
  if (!outcome.ok) return { ok: false, error: outcome.cancelled ? null : outcome.error };
  const result = outcome.result as { detected_items?: DetectedItem[] } | undefined;
  return { ok: true, items: result?.detected_items ?? [] };
}
