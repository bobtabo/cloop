/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WearRecordItemCondition } from '../condition/wear-record-item-condition';
import type { WearRecordItem } from '../entity/wear-record-item';
import type { WearStatsVo } from '../valueobject/wear-stats-vo';

/**
 * 着用したアイテム（wear_record_items）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface WearRecordItemRepository {
  /**
   * 条件に合う着用したアイテムを取得します。
   *
   * @param condition - 検索条件
   * @returns 着用したアイテムの一覧
   */
  findByCondition(condition: WearRecordItemCondition): Promise<WearRecordItem[]>;
  /**
   * 条件に合う着用を、アイテムごとに集計します（着用日は着用履歴を参照します。未着用のアイテムは含めません）。
   *
   * @param condition - 検索条件
   * @returns アイテムごとの着用の集計
   */
  findWearStats(condition: WearRecordItemCondition): Promise<WearStatsVo[]>;
  /**
   * 条件に合う着用から参照されている画像のキーを検索します（#24。アイテムから外しても消さずに残すためです）。
   *
   * @param condition - 検索条件
   * @returns 参照されている画像のキー
   */
  findReferencedImageKeys(condition: WearRecordItemCondition): Promise<Set<string>>;
  /**
   * 着用したアイテムを登録します（トランザクションの中で呼びます）。
   *
   * @param items - 登録する着用したアイテム
   */
  create(items: readonly WearRecordItem[]): Promise<void>;
  /**
   * 条件に合う着用したアイテムを削除します（トランザクションの中で呼びます）。
   *
   * @param condition - 検索条件
   */
  deleteByCondition(condition: WearRecordItemCondition): Promise<void>;
}
