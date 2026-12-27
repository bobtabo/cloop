/** 商品情報の連携の解除の入力。 */
export class ItemProductDeleteDto {
  constructor(
    readonly userId: number,
    readonly itemId: number,
    readonly version: number,
  ) {}
}
