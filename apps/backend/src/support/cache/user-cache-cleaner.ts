/** ユーザーに紐づくキーの削除（退会時。#23・#30）。 */
export interface UserCacheCleaner {
  /** 用途（省略するとすべての用途）のキーを消し、消した数を返す。 */
  deleteUserKeys(userId: number, purposes?: readonly string[]): Promise<number>;
}
