/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Feeling } from '@cloop/shared';

import type { WearEvaluation } from '../../../domain/wear-record/entity/wear-record';

/**
 * 着用時の評価（体感・満足度・メモ）の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearEvaluationDto implements WearEvaluation {
  /** 暑さ・寒さに対する評価。 */
  feeling: Feeling | null = null;
  /** 服装に対する満足度（1〜5）。 */
  satisfaction: number | null = null;
  /** メモ。 */
  memo: string | null = null;
}
