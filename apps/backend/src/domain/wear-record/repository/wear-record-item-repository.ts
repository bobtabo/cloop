import type { WearStatsVo } from '../valueobject/wear-stats-vo';

/**
 * 着用履歴のアイテム（wear_record_items）のリポジトリ。
 * 着用履歴の登録・編集は #138 で足す。
 */
export interface WearRecordItemRepository {
  /** アイテムごとの着用の集計（着用日は着用履歴を参照する。未着用のアイテムは含めない）。 */
  findWearStats(userId: number, itemIds: readonly number[]): Promise<WearStatsVo[]>;
  /** 着用履歴から参照されている画像のキー（#24。アイテムから外しても消さずに残す）。 */
  findReferencedImageKeys(userId: number, keys: readonly string[]): Promise<Set<string>>;
}
