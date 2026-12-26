import type { JobMessage } from '../../../../domain/job';

/** ジョブの実行の入力（SQS のメッセージと受信回数）。 */
export class JobRunDto {
  constructor(
    readonly message: JobMessage,
    /** 受信回数（1 から。SQS の ApproximateReceiveCount）。 */
    readonly receiveCount: number,
  ) {}
}
