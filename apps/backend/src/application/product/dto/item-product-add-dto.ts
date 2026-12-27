/** 商品情報の取得・連携の入力。 */
export class ItemProductAddDto {
  constructor(
    readonly userId: number,
    readonly itemId: number,
    readonly version: number,
  ) {}
}
