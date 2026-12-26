import type { UserFields } from '../entity/user';

/** ユーザー（users）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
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
