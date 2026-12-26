import type { AccountCleanupMessage } from '../../domain/account';
import { userImagePrefixes } from '../../domain/image';
import { UserCondition } from '../../domain/user/condition/user-condition';
import type { UserRepository } from '../../domain/user/repository/user-repository';
import type { UserCacheCleaner } from '../../support/user-cache-cleaner';
import type { ImageStorage } from '../../domain/image/gateway/image-storage';
import type { Logger } from '../../support/logger';
import type { JobOutcome } from './worker';

export type AccountCleanupDeps = {
  users: Pick<UserRepository, 'findById'>;
  storage: Pick<ImageStorage, 'deletePrefix'>;
  keys: UserCacheCleaner;
  logger: Logger;
};

export type AccountCleanupOptions = {
  /** デッドレターキューに移すまでの受信回数（SQS の maxReceiveCount と合わせる）。 */
  maxReceiveCount: number;
  /** 再試行の間隔（秒）。回数ごとに延ばす。 */
  retryDelaySeconds?: (receiveCount: number) => number;
};

const defaultRetryDelay = (receiveCount: number) => Math.min(30 * 2 ** (receiveCount - 1), 900);

/**
 * 退会したユーザーの画像（S3）とキャッシュ（Valkey）を消す（#30）。
 * - 何度実行しても結果は変わらない（SQS の重複配信・再試行に備える）
 * - ユーザーがまだいるときは消さない（退会の DB の削除より先に届いた・DB の削除に失敗した）。後でもう一度確かめる
 * - 失敗したら、回数の上限まで再試行する。上限に達したら、ログに残してデッドレターキューに移す（監視で検知する。#50）
 */
export function createAccountCleanupWorker(deps: AccountCleanupDeps, options: AccountCleanupOptions) {
  const retryDelay = options.retryDelaySeconds ?? defaultRetryDelay;

  return async function cleanupAccount(message: AccountCleanupMessage, receiveCount: number): Promise<JobOutcome> {
    const { logger } = deps;
    const fields = { user_id: message.userId, receive_count: receiveCount };
    const giveUp = receiveCount >= options.maxReceiveCount;
    try {
      if ((await deps.users.findById(new UserCondition({ id: message.userId }))) !== null) {
        if (giveUp) {
          // 退会の DB の削除に失敗した（退会は完了していない）。消さずにデッドレターキューに移す
          logger.error('account_cleanup_user_exists', { ...fields, dead_letter: true });
          return { action: 'retry', delaySeconds: 0 };
        }
        logger.info('account_cleanup_waiting', fields);
        return { action: 'retry', delaySeconds: retryDelay(receiveCount) };
      }
      let images = 0;
      for (const prefix of userImagePrefixes(message.userId)) {
        images += await deps.storage.deletePrefix(prefix);
      }
      const keys = await deps.keys.deleteUserKeys(message.userId);
      logger.info('account_cleaned_up', { ...fields, deleted_images: images, deleted_keys: keys });
      return { action: 'done' };
    } catch (error) {
      if (giveUp) {
        logger.error('account_cleanup_failed', { ...fields, dead_letter: true, error });
        return { action: 'retry', delaySeconds: 0 };
      }
      logger.warn('account_cleanup_retry', { ...fields, error });
      return { action: 'retry', delaySeconds: retryDelay(receiveCount) };
    }
  };
}

export type CleanupAccount = ReturnType<typeof createAccountCleanupWorker>;
