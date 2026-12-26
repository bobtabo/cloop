import { AccountAlreadyExistsError } from '../../../domain/user/account-already-exists-error';
import { LoginVo } from '../../../domain/user/valueobject/login-vo';
import type { TransactionRunner } from '../../../support/database/transaction-runner';
import type { UserLoginDto } from './dto/user-login-dto';
import type { UserService } from './user-service';

/**
 * ログインするユーザーの特定・登録。プロバイダーのアカウントでユーザーを探し、いなければ登録する。
 * 同じプロバイダーのアカウントで同時に初回ログインしたら、作られた方のユーザーでログインする。
 */
export class UserLogin {
  constructor(
    private readonly service: UserService,
    private readonly transactions: TransactionRunner,
  ) {}

  async execute(dto: UserLoginDto): Promise<LoginVo> {
    const now = this.service.now();
    const existing = await this.service.findAccount(dto.identity);
    if (existing !== null) {
      await this.service.recordLogin(existing, dto.identity, now);
      return new LoginVo(existing.userId, false);
    }
    try {
      const userId = await this.transactions.run(() => this.service.register(dto.identity, now));
      return new LoginVo(userId, true);
    } catch (error) {
      if (!(error instanceof AccountAlreadyExistsError)) throw error;
      const created = await this.service.findAccount(dto.identity);
      if (created === null) throw error;
      await this.service.recordLogin(created, dto.identity, now);
      return new LoginVo(created.userId, false);
    }
  }
}
