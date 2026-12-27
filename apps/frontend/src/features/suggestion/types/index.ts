/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

/** ユーザーの提案結果（初回と直前の 1 組）と、提案の条件・提案に使った天気予報。 */
export type SuggestionSet = components['schemas']['SuggestionSet'];

/** 提案の条件。 */
export type SuggestionCondition = components['schemas']['SuggestionCondition'];

/** 1 回の提案結果。 */
export type Suggestion = components['schemas']['Suggestion'];

/** 全身コーディネートの案。 */
export type Outfit = Suggestion['outfits'][number];

/** カテゴリー別の候補。 */
export type CandidateGroup = Suggestion['candidates'][number];

/** 提案に含まれるアイテム。 */
export type SuggestedItem = components['schemas']['SuggestedItem'];

/** 再提案の指定。 */
export type SuggestionRegeneration = components['schemas']['SuggestionRegeneration'];

/** 着用シーン。 */
export type SceneCode = NonNullable<SuggestionCondition['scene']>;

/** 着用時の暑さ／寒さの評価。 */
export type FeelingCode = NonNullable<components['schemas']['WearEvaluation']['feeling']>;

/** 着用したい・避けたいアイテムとして選んだもの。 */
export type PickedItem = Pick<SuggestedItem, 'id' | 'name' | 'category' | 'image_url'>;
