/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Logger } from '../../support/logging/logger';
import type { JobOutcome } from './job-run';
import type { AccountCleanupService } from './account-cleanup-service';
import type { AccountCleanupDto } from './dto/account-cleanup-dto';

export type AccountCleanupOptions = {
  /** デッドレターキューに移すまでの受信回数（SQS の maxReceiveCount と合わせる）。 */
  maxReceiveCount: number;
  /**
   * 再試行の間隔（秒）。
   * 回数ごとに延ばす。
   */
  retryDelaySeconds?: (receiveCount: number) => number;
};

/**
 * 再試行までの待ち時間（受信回数ごとに延ばす）を求めます。
 *
 * @param receiveCount - メッセージの受信回数
 * @returns 待ち時間（秒）
 */
const defaultRetryDelay = (receiveCount: number) => Math.min(30 * 2 ** (receiveCount - 1), 900);

/**
 * 退会したユーザーの画像（S3）とキャッシュ（Valkey）を消す UseCase クラスです（#30）。
 * - 何度実行しても結果は変わりません（SQS の重複配信・再試行に備えます）
 * - ユーザーがまだいるときは消しません（退会の DB の削除より先に届いた・DB の削除に失敗した）。
 *   後でもう一度確かめます
 * - 失敗したら、回数の上限まで再試行します。
 *   上限に達したら、ログに残してデッドレターキューに移します（監視で検知します、#50）
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AccountCleanup {
  private readonly retryDelay: (receiveCount: number) => number;

  /**
   * コンストラクタです。
   *
   * @param service - 退会の後片付けの Service
   * @param logger - ロガー
   * @param options - 再試行の回数の上限・待ち時間
   */
  constructor(
    private readonly service: AccountCleanupService,
    private readonly logger: Logger,
    private readonly options: AccountCleanupOptions,
  ) {
    this.retryDelay = options.retryDelaySeconds ?? defaultRetryDelay;
  }

  /**
   * 退会したユーザーの画像とキャッシュを消します。
   *
   * @param dto - 入力の DTO
   * @returns 処理の結果（完了・再試行・デッドレターキューへの移動）
   */
  async execute(dto: AccountCleanupDto): Promise<JobOutcome> {
    const { logger } = this;
    const { userId } = dto.message;
    const fields = { user_id: userId, receive_count: dto.receiveCount };
    const giveUp = dto.receiveCount >= this.options.maxReceiveCount;
    try {
      if (await this.service.userExists(userId)) {
        if (giveUp) {
          // 退会の DB の削除に失敗した（退会は完了していない）、消さずにデッドレターキューに移す
          logger.error('account_cleanup_user_exists', { ...fields, dead_letter: true });
          return { action: 'retry', delaySeconds: 0 };
        }
        logger.info('account_cleanup_waiting', fields);
        return { action: 'retry', delaySeconds: this.retryDelay(dto.receiveCount) };
      }
      const images = await this.service.deleteImages(userId);
      const keys = await this.service.deleteKeys(userId);
      logger.info('account_cleaned_up', { ...fields, deleted_images: images, deleted_keys: keys });
      return { action: 'done' };
    } catch (error) {
      if (giveUp) {
        logger.error('account_cleanup_failed', { ...fields, dead_letter: true, error });
        return { action: 'retry', delaySeconds: 0 };
      }
      logger.warn('account_cleanup_retry', { ...fields, error });
      return { action: 'retry', delaySeconds: this.retryDelay(dto.receiveCount) };
    }
  }
}
