/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { schemaPropertyLimit } from '@cloop/api';

import { EMPTY_EVALUATION, type EvaluationForm } from '@/features/history';

/** 着用したい・避けたいアイテムを選べる数（提案の API の上限）。 */
export const MAX_PICKED_ITEMS = schemaPropertyLimit('SuggestionCondition', 'wanted_item_ids');

/** 提案の流れの段階（#41、条件 → 提案中 → 提案結果 → 着用履歴の登録 → 登録完了）。 */
export type SuggestionStep = 'condition' | 'suggesting' | 'result' | 'record' | 'recorded';

/** 着用予定日（今日・明日）。 */
export type TargetDay = 'today' | 'tomorrow';

/** 着用履歴の登録で入力する評価。 */
export type RecordForm = EvaluationForm;

/** 評価の入力の初期値。 */
export const EMPTY_RECORD: RecordForm = EMPTY_EVALUATION;

/** 提案結果がなくなっていたときの案内。 */
export const SUGGESTION_GONE = 'これまでの提案結果が見つかりませんでした。もう一度提案してください。';
