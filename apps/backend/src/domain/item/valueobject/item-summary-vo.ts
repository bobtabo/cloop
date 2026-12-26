import type { Category, Color } from '@cloop/shared';
import { assign } from '../../../support/mappers/assign';

/** 一覧のアイテム（代表画像は表示用の URL）。 */
export class ItemSummaryVo {
  readonly id!: number;
  readonly name!: string;
  readonly category!: Category;
  readonly color!: Color | null;
  readonly brand!: string | null;
  readonly isFavorite!: boolean;
  /** 代表画像の URL（画像が無ければ null）。 */
  readonly imageUrl!: string | null;

  constructor(fields: Omit<ItemSummaryVo, never>) {
    assign(this, fields);
  }
}
