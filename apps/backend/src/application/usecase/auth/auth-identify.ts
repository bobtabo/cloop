import { AccountAlreadyExistsError } from '../../../domain/user/account-already-exists-error';
import { LoginVo } from '../../../domain/user/valueobject/login-vo';
import type { TransactionRunner } from '../../port/transaction';
import type { AuthService } from './auth-service';
import type { AuthIdentifyDto } from './dto/auth-identify-dto';

/**
 * ユーザーの特定・登録（ログインの前半）。プロバイダーのアカウントでユーザーを探し、いなければ登録する。
 * 同じプロバイダーのアカウントで同時に初回ログインしたら、作られた方のユーザーでログインする。
 */
export class AuthIdentify {
  constructor(
    private readonly service: AuthService,
    private readonly transactions: TransactionRunner,
  ) {}

  async execute(dto: AuthIdentifyDto): Promise<LoginVo> {
    const now = this.service.now();
    const existing = await this.service.findUserProvider(dto.identity);
    if (existing !== null) {
      await this.service.recordLogin(existing, dto.identity, now);
      return new LoginVo(existing.userId, false);
    }
    try {
      const userId = await this.transactions.run(() => this.service.register(dto.identity, now));
      return new LoginVo(userId, true);
    } catch (error) {
      if (!(error instanceof AccountAlreadyExistsError)) throw error;
      const created = await this.service.findUserProvider(dto.identity);
      if (created === null) throw error;
      await this.service.recordLogin(created, dto.identity, now);
      return new LoginVo(created.userId, false);
    }
  }
}
