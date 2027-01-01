/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 一覧のページの情報（ページ番号の方式）の Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PagerResponse {
  /**
   * ページの情報を、API の形にします。
   *
   * @param vo - 全件数・ページ番号・1 ページの件数
   * @returns ページの情報
   */
  static of(vo: { total: number; page: number; limit: number }) {
    return {
      current_page: vo.page,
      last_page: Math.max(Math.ceil(vo.total / vo.limit), 1),
      per_page: vo.limit,
      total: vo.total,
    };
  }
}
