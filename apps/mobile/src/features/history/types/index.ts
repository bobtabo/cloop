import type { ImageSourcePropType } from 'react-native';

/** 着用履歴。記録した時点のコーデ（画像・タグ）を保持する。 */
export type WearRecord = {
  id: string;
  image?: ImageSourcePropType;
  tags: string[];
  /** 主役のアイテム名、またはコーデの名称 */
  name: string;
  /** 表示用の日付（例: 2026年12月20日） */
  wornOn: string;
};
