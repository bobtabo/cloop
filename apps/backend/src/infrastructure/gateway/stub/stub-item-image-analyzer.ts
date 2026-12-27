/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemImageAnalyzer } from '../../../domain/item-analysis/gateway/item-image-analyzer';
import type { Logger } from '../../../support/logging/logger';

/**
 * 画像解析の偽物（ローカル・テスト用。Gemini API のキーが無いときに使う。#35）のクラスです。
 *
 * 外部に画像を送らず、画像ごとに中央のアイテムを 1 つ検出したことにします（決まった結果を返します）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class StubItemImageAnalyzer implements ItemImageAnalyzer {
  /**
   * コンストラクタです。
   *
   * @param logger - ロガー
   */
  constructor(private readonly logger?: Logger) {}

  /**
   * {@inheritDoc ItemImageAnalyzer.analyze}
   */
  analyze(images: readonly Uint8Array[]): Promise<unknown> {
    this.logger?.info('ai_stub', { purpose: 'item_analysis', image_count: images.length });
    return Promise.resolve({
      items: images.map((_, index) => ({
        name: `アイテム ${index + 1}（解析の偽物）`,
        category: 'tops',
        color: null,
        pattern: null,
        material: null,
        thickness: null,
        size: null,
        brand: null,
        appearances: [{ image: index, box_2d: [100, 100, 900, 900] }],
        best: 0,
      })),
    });
  }
}
