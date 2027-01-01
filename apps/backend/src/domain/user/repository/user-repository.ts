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
   * 条件に合うユーザーを、登録の新しい順に取得します（管理サイトの一覧）。
   *
   * @param condition - 検索条件（`limit` を指定すれば、`page` のページだけ）
   * @returns ユーザーの一覧
   */
  findByCondition(condition: UserCondition): Promise<User[]>;
  /**
   * 条件に合うユーザーの件数を返します（ページの指定は使わない）。
   *
   * @param condition - 検索条件
   * @returns 件数
   */
  countByCondition(condition: UserCondition): Promise<number>;
  /**
   * ユーザーを登録します。
   *
   * @param user - 登録するユーザー
   * @returns ID の入ったユーザー
   */
  create(user: User): Promise<User>;
  /**
   * ユーザーを更新します（利用状態）。
   *
   * @param user - 更新するユーザー
   */
  update(user: User): Promise<void>;
  /**
   * ユーザーを物理削除します（関連する行は ON DELETE CASCADE で消えます）。
   *
   * @param user - 削除するユーザー
   */
  delete(user: User): Promise<void>;
}
