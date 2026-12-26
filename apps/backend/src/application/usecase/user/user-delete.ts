import { BusinessRuleError } from '../../../domain/error';
import type { AccountCleanupQueue } from '../../../domain/account/gateway/account-cleanup-queue';
import type { UserDeleteDto } from './dto/user-delete-dto';
import type { UserService } from './user-service';

/**
 * 退会。再認証したプロバイダーのアカウントがこのユーザーのものか確かめ、DB のユーザーを物理削除する。
 * 画像・キャッシュ（ログイン状態を含む）の削除は、非同期の後片付けに任せる（完了は待たない）。
 * - 後片付けのメッセージを先に送る。送れなければ（503）何も消さず、再試行してもらう
 *   （DB を消した後に送れないと、画像を消す手段がなくなるため）。後片付けは、ユーザーが消えるまで待ってから消す
 * - 再認証したプロバイダーのアカウントが、このユーザーのものでなければ 400（invalid_authorization）
 */
export class UserDelete {
  constructor(
    private readonly service: UserService,
    private readonly cleanupQueue: AccountCleanupQueue,
  ) {}

  async execute(dto: UserDeleteDto): Promise<void> {
    const user = await this.service.findUser(dto.userId);
    const owner = await this.service.findAccount(dto.identity);
    if (owner?.userId !== dto.userId) throw new BusinessRuleError('invalid_authorization');

    await this.cleanupQueue.sendAccountCleanup({
      kind: 'account_cleanup',
      userId: dto.userId,
      requestId: dto.requestId,
    });
    await this.service.deleteUser(user);
    this.service.logger.info('account_deleted', { user_id: dto.userId, provider: dto.identity.provider });
  }
}
