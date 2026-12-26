import type { UserCondition } from '../condition/user-condition';
import type { User } from '../entity/user';

/** ユーザー（users）。 */
export interface UserRepository {
  /** Condition の id で探す。 */
  findById(condition: UserCondition): Promise<User | null>;
  /**
   * Condition の id のユーザーの行をロックして取る（トランザクションの中で呼ぶ）。
   * 同じユーザーの連携の解除を順に並べ、2 つを同時に解除して 0 件にしないため。
   */
  lockById(condition: UserCondition): Promise<User | null>;
  /** 登録して、ID の入ったユーザーを返す。 */
  create(user: User): Promise<User>;
  /** 物理削除する（関連する行は ON DELETE CASCADE で消える）。 */
  delete(user: User): Promise<void>;
}
