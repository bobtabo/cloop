/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserCondition } from '../condition/user-condition';
import type { User } from '../entity/user';

/**
 * ユーザー（users）の Repository インターフェースです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface UserRepository {
  /**
   * ユーザーを 1 件取得します。
   *
   * @param condition - 検索条件
   * @returns ユーザーのエンティティ。
   * 無ければ null
   */
  findById(condition: UserCondition): Promise<User | null>;
  /**
   * ユーザーを 1 件、行をロックして取得します（トランザクションの中で呼びます）。
   * 同じユーザーの連携の解除を順に並べ、2 つを同時に解除して 0 件にしないためです。
   *
   * @param condition - 検索条件
   * @returns ユーザーのエンティティ。
   * 無ければ null
   */
  lockById(condition: UserCondition): Promise<User | null>;
  /**
   * ユーザーを登録します。
   *
   * @param user - 登録するユーザー
   * @returns ID の入ったユーザー
   */
  create(user: User): Promise<User>;
  /**
   * ユーザーを物理削除します（関連する行は ON DELETE CASCADE で消えます）。
   *
   * @param user - 削除するユーザー
   */
  delete(user: User): Promise<void>;
}
