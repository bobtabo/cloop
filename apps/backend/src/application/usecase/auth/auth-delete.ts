import { BusinessRuleError } from '../../../domain/error';
import type { AccountCleanupQueue } from '../../port/account-cleanup';
import type { AuthService } from './auth-service';
import type { AuthDeleteDto } from './dto/auth-delete-dto';

/**
 * 退会。再認証したプロバイダーのアカウントがこのユーザーのものか確かめ、DB のユーザーを物理削除する
 * （ログイン状態も消える）。画像・キャッシュの削除は、非同期の後片付けに任せる（完了は待たない）。
 * - 後片付けのメッセージを先に送る。送れなければ（503）何も消さず、再試行してもらう
 *   （DB を消した後に送れないと、画像を消す手段がなくなるため）。後片付けは、ユーザーが消えるまで待ってから消す
 * - 再認証したプロバイダーのアカウントが、このユーザーのものでなければ 400（invalid_authorization）
 */
export class AuthDelete {
  constructor(
    private readonly service: AuthService,
    private readonly cleanupQueue: AccountCleanupQueue,
  ) {}

  async execute(dto: AuthDeleteDto): Promise<void> {
    await this.service.assertUserExists(dto.userId);
    const owner = await this.service.findUserProvider(dto.identity);
    if (owner?.userId !== dto.userId) throw new BusinessRuleError('invalid_authorization');

    await this.cleanupQueue.sendAccountCleanup({
      kind: 'account_cleanup',
      userId: dto.userId,
      requestId: dto.requestId,
    });
    await this.service.deleteUser(dto.userId);
    this.service.logger.info('account_deleted', { user_id: dto.userId, provider: dto.identity.provider });
  }
}
