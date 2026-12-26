import { assign } from '../../../support/mappers/assign';

/** ユーザーの列（users）。 */
export type UserFields = {
  /** 未登録は null。 */
  id: number | null;
  createdAt: Date;
  updatedAt: Date;
};

/** ユーザー（users の 1 行）。メールアドレスなどは連携（UserProvider）に持つ。 */
export class User {
  id!: number | null;
  createdAt!: Date;
  updatedAt!: Date;

  constructor(fields: UserFields) {
    assign(this, fields);
  }

  /** 新しいユーザー（未登録）。 */
  static create(now: Date): User {
    return new User({ id: null, createdAt: now, updatedAt: now });
  }

  /** 登録済みの ID（未登録で呼んだら誤り）。 */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録のユーザーです');
    return this.id;
  }
}
