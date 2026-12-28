/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import { Feeling, Scene, WeatherCondition as WeatherConditionEnum, type CodeOf } from '@cloop/shared';

/** 着用シーン（#3、区分値のコード、表示名は Scene.label で取る） */
export const wearScenes = Scene.codes;
export type WearScene = CodeOf<typeof Scene>;

/** 暑さ／寒さに対する評価（体感評価、#3 §4.1、表示名は Feeling.label で取る） */
export const wearFeelings = Feeling.codes;
export type WearFeeling = CodeOf<typeof Feeling>;

/** 天候（表示名は WeatherCondition.label で取る） */
export const weatherConditions = WeatherConditionEnum.codes;
export type WeatherCondition = CodeOf<typeof WeatherConditionEnum>;

/** 服装に対する満足度（星 5 段階、#3 §4.2） */
export type Satisfaction = 1 | 2 | 3 | 4 | 5;

/** 満足度の選択肢。 */
export const satisfactions: readonly Satisfaction[] = [1, 2, 3, 4, 5];

/** 着用履歴。 */
export type WearRecord = components['schemas']['WearRecord'];

/** 着用したアイテム（登録時点の名前・カテゴリー・代表画像と、論理削除済みか）。 */
export type WornItem = components['schemas']['WornItem'];

/** カレンダーの 1 日分（着用履歴のある日だけ）。 */
export type WearCalendarDay = components['schemas']['WearCalendarDay'];

/** 気象の観測値。 */
export type WeatherObservation = components['schemas']['WeatherObservation'];

/** 活動地域。 */
export type RegionCode = WearRecord['region'];

/** メモの上限の文字数（API の上限）。 */
export const MEMO_MAX_LENGTH = 1000;

/** 1 つの着用履歴に入れられるアイテムの数（API の上限）。 */
export const MAX_WORN_ITEMS = 30;

/** 着用時の評価の入力（どれも任意）。 */
export type EvaluationForm = { feeling: WearFeeling | null; satisfaction: Satisfaction | null; memo: string };

/** 評価の入力の初期値（未入力）。 */
export const EMPTY_EVALUATION: EvaluationForm = { feeling: null, satisfaction: null, memo: '' };

/**
 * 着用履歴の評価から、評価の入力を作ります。
 *
 * @param record - 着用履歴
 * @returns 評価の入力
 * @author satoshi.nagashiba@gmail.com
 */
export const toEvaluationForm = (record: WearRecord): EvaluationForm => ({
  feeling: record.feeling ?? null,
  satisfaction: (record.satisfaction ?? null) as Satisfaction | null,
  memo: record.memo ?? '',
});

/**
 * 評価の入力から、API に送る評価を作ります（空のメモは null）。
 *
 * @param form - 評価の入力
 * @returns 評価
 * @author satoshi.nagashiba@gmail.com
 */
export const toEvaluation = (form: EvaluationForm) => ({
  feeling: form.feeling,
  satisfaction: form.satisfaction,
  memo: form.memo.trim() === '' ? null : form.memo.trim(),
});

/**
 * 評価が 1 つでも入っているかを返します（一覧の未評価の印に使う）。
 *
 * @param record - 着用履歴
 * @returns 評価済みか
 * @author satoshi.nagashiba@gmail.com
 */
export const isEvaluated = (record: Pick<WearRecord, 'feeling' | 'satisfaction' | 'memo'>): boolean =>
  record.feeling != null || record.satisfaction != null || (record.memo != null && record.memo !== '');

/**
 * 着用履歴の ID として正しいか（正の整数か）を返します。
 * 画面のパラメーターから変換した ID を確かめるのに使います。
 *
 * @param id - 調べる ID
 * @returns 正しければ true
 * @author satoshi.nagashiba@gmail.com
 */
export const isRecordId = (id: number | undefined): id is number =>
  id !== undefined && Number.isSafeInteger(id) && id > 0;
