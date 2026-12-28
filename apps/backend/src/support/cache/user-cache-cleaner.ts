/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * ユーザーに紐づくキーを削除するインターフェースです（退会時、#23・#30）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface UserCacheCleaner {
  /**
   * ユーザーの、用途ごとのキーを削除します。
   *
   * @param userId - ユーザー ID
   * @param purposes - 用途の一覧（省略するとすべての用途）
   * @returns 削除した数
   */
  deleteUserKeys(userId: number, purposes?: readonly string[]): Promise<number>;
}
