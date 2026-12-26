/** 確かめたログイン状態。 */
export class SessionVo {
  constructor(
    readonly userId: number,
    /** 有効期限を延ばしたら true（Web アプリのクッキーの期限も延ばす）。 */
    readonly extended: boolean,
  ) {}
}
