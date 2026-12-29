/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ManagementAccount } from '../entity/management-account';

/**
 * 管理サイトのアカウントの一覧（1 ページ）の値オブジェクトクラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ManagementAccountListVo {
  /**
   * コンストラクタです。
   *
   * @param accounts - そのページのアカウント
   * @param total - 全件数
   * @param page - ページ番号
   * @param limit - 1 ページの件数
   */
  constructor(
    readonly accounts: readonly ManagementAccount[],
    readonly total: number,
    readonly page: number,
    readonly limit: number,
  ) {}
}
