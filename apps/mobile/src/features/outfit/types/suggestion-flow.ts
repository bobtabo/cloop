/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ErrorDescription } from '@cloop/api';

import { EMPTY_EVALUATION, type EvaluationForm } from '@/features/history/types';

import type { SuggestionPhase } from './suggestion';

/** 提案がなくなっていた（保持期間が過ぎた等）ときの案内。 */
export const SUGGESTION_GONE = 'これまでの提案結果が見つかりませんでした。もう一度提案してください。';

/** 提案の状態。 */
export type SuggestState =
  | { type: 'idle' }
  | { type: 'running'; phase: SuggestionPhase }
  | { type: 'failed'; error: ErrorDescription }
  | { type: 'done' };

/** 着用履歴の登録で入力する評価（すべて任意）。 */
export type RecordForm = EvaluationForm;

/** 評価の入力の初期値。 */
export const EMPTY_RECORD: RecordForm = EMPTY_EVALUATION;

/**
 * 再提案・元に戻すの結果。
 * gone なら提案結果がなくなっていたため、条件の入力からやり直す。
 */
export type ChangeResult = 'ok' | 'gone' | 'failed';
