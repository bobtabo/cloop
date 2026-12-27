/** アップロードの受け付けの入力。 */
export class ImageUploadAddDto {
  constructor(
    readonly userId: number,
    /** アップロードする画像ごとの形式（Content-Type）。 */
    readonly contentTypes: readonly string[],
  ) {}
}
