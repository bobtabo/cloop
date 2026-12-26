import type { ItemAttributes } from '../../../../domain/item/entity/item';

/** アイテムの一括登録の入力。 */
export class ItemAddDto {
  constructor(
    readonly userId: number,
    /** 登録するアイテム（属性と、一時領域の画像のキー）。 */
    readonly items: readonly (ItemAttributes & { imageKeys: readonly string[] })[],
  ) {}
}
