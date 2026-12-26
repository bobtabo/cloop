/** アイテムの削除の入力。 */
export class ItemDeleteDto {
  constructor(
    readonly userId: number,
    readonly itemId: number,
    readonly version: number,
  ) {}
}
