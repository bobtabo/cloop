/** ログイン中のユーザーの入力。 */
export class AuthMeDto {
  constructor(
    readonly userId: number,
    /** いまのログイン状態の JWT（ログイン中のプロバイダーを決める）。 */
    readonly token: string,
  ) {}
}
