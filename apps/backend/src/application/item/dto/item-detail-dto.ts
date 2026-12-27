/** アイテムの詳細の入力。 */
export class ItemDetailDto {
  constructor(
    readonly userId: number,
    readonly itemId: number,
  ) {}
}
