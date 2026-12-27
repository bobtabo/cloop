/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Job } from '../../../domain/job';

/**
 * 提案・再提案のジョブの処理の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionRunDto {
  /**
   * コンストラクタです。
   *
   * @param job - 実行するジョブ
   */
  constructor(readonly job: Job) {}
}
