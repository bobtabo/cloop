/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * ジョブの状態の問い合わせの入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class JobDetailDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param jobId - ジョブ ID
   */
  constructor(
    readonly userId: number,
    readonly jobId: string,
  ) {}
}
