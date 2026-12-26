import type { WearRecordItemCondition } from '../condition/wear-record-item-condition';
import type { WearStatsVo } from '../valueobject/wear-stats-vo';

/**
 * 着用したアイテム（wear_record_items）のリポジトリ。
 * 着用履歴の登録・編集は #138 で足す。
 */
export interface WearRecordItemRepository {
  /** 条件に合う着用の、アイテムごとの集計（着用日は着用履歴を参照する。未着用のアイテムは含めない）。 */
  findWearStats(condition: WearRecordItemCondition): Promise<WearStatsVo[]>;
  /** 条件に合う着用から参照されている画像のキー（#24。アイテムから外しても消さずに残す）。 */
  findReferencedImageKeys(condition: WearRecordItemCondition): Promise<Set<string>>;
}
