/** 画像解析の登録の入力。 */
export class ItemAnalysisAddDto {
  constructor(
    readonly userId: number,
    /** 一時領域の画像のキー。 */
    readonly imageKeys: readonly string[],
    /** 登録した API のリクエスト ID（ワーカーのログを追えるようにする）。 */
    readonly requestId?: string,
  ) {}
}
