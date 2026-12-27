/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { WearEvaluationDto } from './wear-evaluation-dto';
import { WearRecordInputDto } from './wear-record-input-dto';

/**
 * 着用履歴の登録の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordAddDto {
  userId = 0;
  /** 着用情報。 */
  input = new WearRecordInputDto();
  /** 着用したアイテム。 */
  itemIds: number[] = [];
  /** 着用時の評価。 */
  evaluation = new WearEvaluationDto();
}
