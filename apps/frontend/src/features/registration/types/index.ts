/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

/** 画像解析で検出したアイテム。 */
export type DetectedItem = components['schemas']['ItemAnalysisResult']['detected_items'][number];

/** 選んだ画像（プレビューの URL 付き）。 */
export type SelectedImage = {
  id: string;
  file: File;
  /** プレビューの URL（URL.createObjectURL。使い終わったら解放する）。 */
  previewUrl: string;
};
