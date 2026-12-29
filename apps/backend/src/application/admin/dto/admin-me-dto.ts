/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * ログイン中のアカウントの入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AdminMeDto {
  /**
   * コンストラクタです。
   *
   * @param accountId - ログイン状態のアカウントの ID
   */
  constructor(readonly accountId: number) {}
}
