/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { BusinessRuleError } from '../../support/errors/business-rule-error';
import type { JobQueue } from '../../domain/job/gateway/job-queue';
import type { UserDeleteDto } from './dto/user-delete-dto';
import type { UserService } from './user-service';

/**
 * 退会する UseCase クラスです。再認証したプロバイダーのアカウントがこのユーザーのものか確かめ、DB のユーザーを物理削除します。
 *
 * 画像・キャッシュ（ログイン状態を含む）の削除は、非同期の後片付けに任せます（完了は待ちません）。
 * 後片付けのメッセージを先に送ります。送れなければ何も消さず、再試行してもらいます（DB を消した後に送れないと、画像を消す手段がなくなるためです）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class UserDelete {
  /**
   * コンストラクタです。
   *
   * @param service - ユーザーの Service
   * @param jobQueue - ジョブのキュー（退会の後片付けを送る）
   */
  constructor(
    private readonly service: UserService,
    private readonly jobQueue: Pick<JobQueue, 'sendAccountCleanup'>,
  ) {}

  /**
   * 退会します。
   *
   * @param dto - 入力の DTO
   * @throws BusinessRuleError 再認証したアカウントがこのユーザーのものでないとき（invalid_authorization）
   * @throws ExternalServiceError 後片付けのメッセージを送れなかったとき
   * @throws UnauthenticatedError ユーザーがいないとき
   */
  async execute(dto: UserDeleteDto): Promise<void> {
    const user = await this.service.findUser(dto.userId);
    const owner = await this.service.findAccount(dto.identity);
    if (owner?.userId !== dto.userId) throw new BusinessRuleError('invalid_authorization');

    await this.jobQueue.sendAccountCleanup({
      kind: 'account_cleanup',
      userId: dto.userId,
      requestId: dto.requestId,
    });
    await this.service.deleteUser(user);
    this.service.logger.info('account_deleted', { user_id: dto.userId, provider: dto.identity.provider });
  }
}
