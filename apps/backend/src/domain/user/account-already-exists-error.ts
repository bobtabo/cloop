/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 同じプロバイダーのアカウント・同じ種類のプロバイダーが、すでに登録されている（一意の制約の違反）エラーのクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AccountAlreadyExistsError extends Error {
  /**
   * コンストラクタです。
   *
   * @param options - 原因のエラー
   */
  constructor(options?: { cause?: unknown }) {
    super('account_already_exists', options);
    this.name = 'AccountAlreadyExistsError';
  }
}
