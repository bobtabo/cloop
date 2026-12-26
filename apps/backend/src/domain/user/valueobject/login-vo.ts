/** ユーザーの特定・登録の結果。 */
export class LoginVo {
  constructor(
    readonly userId: number,
    /** 初回登録なら true。 */
    readonly isNewUser: boolean,
  ) {}
}
