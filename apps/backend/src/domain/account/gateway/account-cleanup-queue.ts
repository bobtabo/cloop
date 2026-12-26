import type { AccountCleanupMessage } from '..';

/** 退会したユーザーの後片付けのキュー（#30。実装は SQS。ジョブと同じキューを使う）。 */
export interface AccountCleanupQueue {
  sendAccountCleanup(message: AccountCleanupMessage): Promise<void>;
}
