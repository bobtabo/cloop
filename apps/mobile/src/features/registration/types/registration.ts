/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type components, requestBodyPropertyLimit } from '@cloop/api';

/** 登録を始めた方法。 */
export type PhotoSource = 'camera' | 'album';

/** 撮影・選択した画像（端末のファイル）。 */
export type RegistrationPhoto = {
  id: string;
  uri: string;
  width: number;
  height: number;
};

/** 画像解析で検出したアイテム。 */
export type DetectedItem = components['schemas']['ItemAnalysisResult']['detected_items'][number];

/** 一度に選べる画像の枚数の上限（解析・登録の API の上限）。 */
export const MAX_PHOTOS = requestBodyPropertyLimit('createItemAnalysis', 'image_keys');

/** 一度に登録できる件数（登録の API の上限）。 */
export const MAX_REGISTER_ITEMS = requestBodyPropertyLimit('createItems', 'items');

/** 解析中の段階（画像の準備 → 送信 → 検出）。 */
export type AnalysisPhase = 'prepare' | 'upload' | 'analyze';

/** 解析中の画面に出す段階。 */
export const analysisSteps: readonly { phase: AnalysisPhase; label: string }[] = [
  { phase: 'prepare', label: '画像の準備' },
  { phase: 'upload', label: '画像の送信' },
  { phase: 'analyze', label: 'アイテムの検出' },
];
