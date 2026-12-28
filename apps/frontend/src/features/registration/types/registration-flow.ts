/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { requestBodyPropertyLimit } from '@cloop/api';

/** 一度に選べる画像の枚数の上限（解析・登録の API の上限）。 */
export const MAX_IMAGES = requestBodyPropertyLimit('createItemAnalysis', 'image_keys');

/** 一度に登録できる件数（登録の API の上限）。 */
export const MAX_REGISTER_ITEMS = requestBodyPropertyLimit('createItems', 'items');

/** 登録の流れの段階（#41、登録方法の選択 → 画像の確認 → 解析中 → 登録対象の選択 → 情報の確認・編集 → 登録完了）。 */
export type RegistrationStep = 'method' | 'confirm' | 'analyzing' | 'select' | 'edit' | 'complete';

/** 解析中の段階。 */
export type AnalysisPhase = 'upload' | 'analyze';

/** 何も検出できなかったときの案内。 */
export const NOTHING_DETECTED = '服を検出できませんでした。服がはっきり写った画像を選び直してください。';
