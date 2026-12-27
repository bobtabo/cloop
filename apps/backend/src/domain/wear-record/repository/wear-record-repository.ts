/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { WearRecordCondition } from '../condition/wear-record-condition';
import type { WearRecord } from '../entity/wear-record';

/**
 * 着用履歴の Repository のインターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface WearRecordRepository {
  /**
   * 条件に合う着用履歴を 1 件取得します。
   *
   * @param condition - 検索条件（ID・ユーザー ID など）
   * @returns 着用履歴（無ければ null）
   */
  findById(condition: WearRecordCondition): Promise<WearRecord | null>;
  /**
   * 条件に合う着用履歴を、着用日の順（同じ日は ID の順。向きは condition.sortType）に取得します。
   *
   * @param condition - 検索条件
   * @returns 着用履歴の一覧
   */
  findByCondition(condition: WearRecordCondition): Promise<WearRecord[]>;
  /**
   * 着用履歴を登録します（トランザクションの中で呼びます）。
   *
   * @param record - 登録する着用履歴
   * @returns ID を入れた着用履歴
   */
  create(record: WearRecord): Promise<WearRecord>;
  /**
   * 着用履歴を保存します（楽観排他ロック。updatedAt・version は DB で進めます）。
   *
   * @param record - 保存する着用履歴
   * @param version - 更新前のバージョン
   * @throws NotFoundError 本人の着用履歴が無いとき
   * @throws ConflictError version が違うとき
   */
  update(record: WearRecord, version: number): Promise<void>;
  /**
   * 着用履歴を物理削除します（楽観排他ロック。着用したアイテムも消えます）。
   *
   * @param record - 削除する着用履歴
   * @param version - 削除前のバージョン
   * @throws NotFoundError 本人の着用履歴が無いとき
   * @throws ConflictError version が違うとき
   */
  delete(record: WearRecord, version: number): Promise<void>;
}
