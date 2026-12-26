/** 同じプロバイダーのアカウント・同じ種類のプロバイダーが、すでに登録されている（一意の制約の違反）。 */
export class AccountAlreadyExistsError extends Error {
  constructor(options?: { cause?: unknown }) {
    super('account_already_exists', options);
    this.name = 'AccountAlreadyExistsError';
  }
}
