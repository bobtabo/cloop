/** プロバイダーの連携の状態の入力。 */
export class ProviderListDto {
  constructor(
    readonly userId: number,
    /** いまのログイン状態の JWT（ログイン中のプロバイダーを決める）。 */
    readonly token: string,
  ) {}
}
