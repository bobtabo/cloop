import type { ItemAttributes } from '../../../../domain/item/entity/item';

/** 編集後の画像（既存の画像の ID か、新しくアップロードした画像のキー）。 */
export type ItemImageInput = { imageId: number } | { imageKey: string };

/** アイテムの編集の入力。 */
export class ItemUpdateDto {
  constructor(
    readonly userId: number,
    readonly itemId: number,
    readonly attributes: ItemAttributes,
    /** 編集後の画像（並び順のとおり）。 */
    readonly images: readonly ItemImageInput[],
    readonly version: number,
  ) {}
}
