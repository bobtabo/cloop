import type { UserFields } from '../entity/user';

/** ユーザー（users）の検索条件。エンティティと同じ項目を持つ（どの項目で探すかは、リポジトリのメソッドで決まる）。 */
export class UserCondition {
  readonly id: number | null;
  readonly createdAt: Date | null;
  readonly updatedAt: Date | null;

  constructor(fields: Partial<UserFields> = {}) {
    this.id = fields.id ?? null;
    this.createdAt = fields.createdAt ?? null;
    this.updatedAt = fields.updatedAt ?? null;
  }
}
