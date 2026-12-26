/** 一時領域へのアップロードの受け付け（画像のキーと、アップロードする署名付き URL（POST））。 */
export class UploadVo {
  constructor(
    readonly imageKey: string,
    readonly url: string,
    /** フォームに含める項目（署名・ポリシーなど）。 */
    readonly fields: Record<string, string>,
    readonly expiresAt: Date,
  ) {}
}
