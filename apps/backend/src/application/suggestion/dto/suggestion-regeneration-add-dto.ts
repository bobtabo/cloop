/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category } from '@cloop/shared';

import type { SuggestionRegeneration } from '../../../domain/suggestion';

/**
 * 再提案の登録の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionRegenerationAddDto {
  userId = 0;
  /** 再提案のパターン。 */
  pattern: SuggestionRegeneration['pattern'] = 'all';
  /** 対象の全身のコーディネート（0 始まり、change_items・keep_items のとき）。 */
  outfitIndex: number | null = null;
  /** 変える・残すアイテム（change_items・keep_items のとき）。 */
  itemIds: number[] | null = null;
  /** 候補を出し直すカテゴリー（category のとき）。 */
  category: Category | null = null;
  /** 登録した API のリクエスト ID（ワーカーのログを追えるようにする）。 */
  requestId: string | undefined = undefined;

  /**
   * 再提案の指定にします（パターンごとに使う項目だけを持たせます、項目の有無は入力の検証で確かめ済みです）。
   *
   * @returns 再提案の指定
   */
  regeneration(): SuggestionRegeneration {
    switch (this.pattern) {
      case 'all':
        return { pattern: 'all' };
      case 'category':
        return { pattern: 'category', category: this.category! };
      default:
        return { pattern: this.pattern, outfitIndex: this.outfitIndex!, itemIds: [...new Set(this.itemIds ?? [])] };
    }
  }
}
