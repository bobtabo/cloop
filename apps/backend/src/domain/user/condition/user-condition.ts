import type { UserFields } from '../entity/user';
import { assign } from '../../../support/mappers/assign';

/** ユーザー（users）の検索条件。エンティティと同じ項目を持ち、指定した項目（null 以外）で絞る。 */
export class UserCondition {
  readonly id: number | null = null;
  readonly createdAt: Date | null = null;
  readonly updatedAt: Date | null = null;

  constructor(fields: Partial<UserFields> = {}) {
    assign(this, fields);
  }
}
