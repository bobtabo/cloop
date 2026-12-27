/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { CandidateGroup, Outfit, Suggestion, SuggestedItem, SuggestionSet } from './suggestion';

/** 応答に載せるアイテム（代表画像は署名付き URL）。 */
export type SuggestedItemDetail = Omit<SuggestedItem, 'imageKey'> & { imageUrl: string | null };

/** 応答に載せる提案の結果。 */
export type SuggestionDetail = {
  outfits: (Omit<Outfit, 'items'> & { items: SuggestedItemDetail[] })[];
  candidates: (Omit<CandidateGroup, 'items'> & { items: SuggestedItemDetail[] })[];
};

/** 応答に載せる提案結果（OpenAPI の SuggestionSet）。 */
export type SuggestionSetDetail = Omit<SuggestionSet, 'suggestionId' | 'initial' | 'latest'> & {
  initial: SuggestionDetail;
  latest: SuggestionDetail;
};

/**
 * 提案結果の代表画像を、署名付き URL にします（URL は有効期限があるため、保持せずに問い合わせのたびに作ります）。
 *
 * @param set - 提案結果
 * @param sign - 画像のキーを署名付き URL にする関数
 * @returns 応答に載せる提案結果
 */
export async function toSuggestionSetDetail(
  set: SuggestionSet,
  sign: (key: string) => Promise<string>,
): Promise<SuggestionSetDetail> {
  const urls = new Map<string, Promise<string>>();
  const signOnce = (key: string) => {
    if (!urls.has(key)) urls.set(key, sign(key));
    return urls.get(key)!;
  };
  const toItem = async ({ imageKey, ...item }: SuggestedItem): Promise<SuggestedItemDetail> => ({
    ...item,
    imageUrl: imageKey === null ? null : await signOnce(imageKey),
  });
  const toDetail = async (suggestion: Suggestion): Promise<SuggestionDetail> => ({
    outfits: await Promise.all(
      suggestion.outfits.map(async (outfit) => ({ ...outfit, items: await Promise.all(outfit.items.map(toItem)) })),
    ),
    candidates: await Promise.all(
      suggestion.candidates.map(async (group) => ({ ...group, items: await Promise.all(group.items.map(toItem)) })),
    ),
  });
  return {
    condition: set.condition,
    weather: set.weather,
    initial: await toDetail(set.initial),
    latest: await toDetail(set.latest),
  };
}
