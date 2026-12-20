/** 着用履歴。 */
export type WearRecord = {
  id: string;
  outfitId: string;
  /** 主役のアイテム名、またはコーデの名称 */
  name: string;
  /** 表示用の日付（例: 2026年12月20日） */
  wornOn: string;
};
