/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserSettingCondition } from '../condition/user-setting-condition';
import type { UserSetting } from '../entity/user-setting';

/**
 * 利用設定（user_settings）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface UserSettingRepository {
  /**
   * 利用設定を 1 件取得します。
   *
   * @param condition - 検索条件
   * @returns 利用設定のエンティティ。
   * 無ければ null
   */
  findById(condition: UserSettingCondition): Promise<UserSetting | null>;
  /**
   * 条件に合う利用設定を取得します（管理サイトの一覧で、複数のユーザーの設定をまとめて読む）。
   *
   * @param condition - 検索条件
   * @returns 利用設定の一覧
   */
  findByCondition(condition: UserSettingCondition): Promise<UserSetting[]>;
  /**
   * 利用設定を登録します。
   *
   * @param setting - 登録する利用設定
   */
  create(setting: UserSetting): Promise<void>;
  /**
   * 利用設定を、楽観排他ロックで保存します。
   *
   * @param setting - 保存する利用設定
   * @param version - 更新前のバージョン（楽観排他ロック）
   * @throws ConflictError version が違うとき
   * @throws NotFoundError 行が無いとき
   */
  update(setting: UserSetting, version: number): Promise<void>;
}
