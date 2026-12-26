import type { JobMessage } from '..';

/** ジョブのキュー（#13。実装は SQS）。 */
export interface JobQueue {
  send(message: JobMessage): Promise<void>;
}
