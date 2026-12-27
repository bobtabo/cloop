/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserSettingChange } from '../../../domain/user/entity/user-setting';

/**
 * 利用設定の保存の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserSettingUpdateDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param change - 変更後の利用設定
   * @param version - 更新前のバージョン（楽観排他ロック）
   */
  constructor(
    readonly userId: number,
    readonly change: UserSettingChange,
    readonly version: number,
  ) {}
}
