/** お気に入りの登録・解除の入力。 */
export class ItemFavoriteDto {
  constructor(
    readonly userId: number,
    readonly itemId: number,
    readonly isFavorite: boolean,
  ) {}
}
