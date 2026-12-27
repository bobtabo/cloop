/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { WearEvaluationDto } from './wear-evaluation-dto';

/**
 * 着用時の評価の登録・編集の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordEvaluationUpdateDto {
  userId = 0;
  wearRecordId = 0;
  /** 着用時の評価。 */
  evaluation = new WearEvaluationDto();
  /** 更新前のバージョン（楽観排他ロック）。 */
  version = 0;
}
