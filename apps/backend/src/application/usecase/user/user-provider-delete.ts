import { ConflictError, NotFoundError } from '../../../domain/error';
import type { TransactionRunner } from '../../../support/database/transaction-runner';
import type { UserProviderDeleteDto } from './dto/user-provider-delete-dto';
import type { UserService } from './user-service';

/**
 * 認証プロバイダーの解除。最後の 1 つは解除できない（409）。連携していなければ 404。
 * ログイン中のプロバイダーも解除できる（ログイン状態は続く。再認証は求めない）。
 * ユーザーの行をロックしてから件数を確かめる（2 つを同時に解除して 0 件にしない）。
 */
export class UserProviderDelete {
  constructor(
    private readonly service: UserService,
    private readonly transactions: TransactionRunner,
  ) {}

  async execute(dto: UserProviderDeleteDto): Promise<void> {
    await this.transactions.run(async () => {
      await this.service.lockUser(dto.userId);
      const links = await this.service.findUserProviders(dto.userId);
      const target = links.find((link) => link.provider === dto.provider);
      if (target === undefined) throw new NotFoundError();
      if (links.length <= 1) throw new ConflictError('last_provider');
      await this.service.unlink(target);
    });
    this.service.logger.info('provider_unlinked', { user_id: dto.userId, provider: dto.provider });
  }
}
