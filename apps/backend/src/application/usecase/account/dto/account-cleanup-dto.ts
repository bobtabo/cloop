import type { AccountCleanupMessage } from '../../../../domain/account';

/** 退会の後片付けの入力（SQS のメッセージと受信回数）。 */
export class AccountCleanupDto {
  constructor(
    readonly message: AccountCleanupMessage,
    /** 受信回数（1 から。SQS の ApproximateReceiveCount）。 */
    readonly receiveCount: number,
  ) {}
}
