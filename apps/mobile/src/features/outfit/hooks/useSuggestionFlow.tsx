/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Item, ItemCategory } from '@/features/closet/types';
import { addDays, today } from '@/features/history/types/date';
import { mockRegion } from '@/mocks/data';
import { useMockStore } from '@/mocks/MockStore';
import { mockForecasts, proposeCandidates, proposeOutfits, replaceItems, suggestionReason } from '@/mocks/suggestion';

import type { CandidateGroup, Forecast, Proposal, ReproposalPattern, SuggestionConditions } from '../types';

/** 提案結果（#2 §2.4）。永続管理せず、フロー内だけで保持する（#2 §3.2） */
export type SuggestionResult = {
  items: Item[];
  reason: string;
  /** 再提案した回数（0 は初回の提案） */
  reproposals: number;
};

type SuggestionFlowState = {
  conditions: SuggestionConditions;
  /** 全身コーディネートの、全体を再提案した回数 */
  proposalRound: number;
  /** 表示中の全身コーディネートの提案 */
  proposalIndex: number;
  /**
   * 候補からの入れ替え（カテゴリごと）。アイテムの id なら入れ替え、null なら外す。
   * 提案を切り替えると初期化する
   */
  overrides: Partial<Record<ItemCategory, string | null>>;
  /** 候補の、カテゴリごとの出し直しの回数 */
  candidateRounds: Partial<Record<ItemCategory, number>>;
  result?: SuggestionResult;
};

type SuggestionFlow = SuggestionFlowState & {
  /** 着用予定日（YYYY-MM-DD） */
  date: string;
  forecast: Forecast;
  closetItems: Item[];
  proposals: Proposal[];
  /** 表示中の提案に、候補からの入れ替えを反映した組み合わせ */
  outfit: Item[];
  /** カテゴリごとの入れ替え候補（組み合わせのアイテムを先頭に含める） */
  candidates: CandidateGroup[];
  setCondition: <K extends keyof SuggestionConditions>(key: K, value: SuggestionConditions[K]) => void;
  /** 提案をやり直す（提案・入れ替え・結果を初期化する） */
  startSuggestion: () => void;
  selectProposal: (index: number) => void;
  /** 候補を組み合わせに入れる。組み合わせにあるアイテムをもう一度選ぶと外す */
  toggleCandidate: (item: Item) => void;
  reshuffleCandidates: (category: ItemCategory) => void;
  /** 表示中の組み合わせで決定する */
  decide: () => void;
  repropose: (pattern: ReproposalPattern, itemIds?: string[]) => void;
};

const SuggestionFlowContext = createContext<SuggestionFlow | null>(null);

/** 全体の再提案で、直前と違う組み合わせを探す回数の上限 */
const MAX_REPROPOSAL_ATTEMPTS = 10;

/** 1 カテゴリに表示する入れ替え候補の数 */
const CANDIDATES_PER_CATEGORY = 3;

/**
 * 提案に入れ替えを反映します（カテゴリーの並びは提案どおり。提案に無いカテゴリーは後ろに足します）。
 *
 * @param proposal - 提案のアイテム
 * @param overrides - カテゴリーごとの入れ替え
 * @param items - すべてのアイテム
 * @returns 入れ替えた組み合わせ
 */
const applyOverrides = (proposal: Item[], overrides: SuggestionFlowState['overrides'], items: Item[]) => {
  const byId = (id: string) => items.find((item) => item.id === id);
  const replaced = proposal.flatMap((item) => {
    const override = overrides[item.category];
    if (override === undefined) return [item];
    const next = override === null ? undefined : byId(override);
    return next ? [next] : [];
  });
  const added = (Object.entries(overrides) as [ItemCategory, string | null][]).flatMap(([category, id]) => {
    if (id === null || proposal.some((item) => item.category === category)) return [];
    const item = byId(id);
    return item ? [item] : [];
  });
  return [...replaced, ...added];
};

/**
 * コーディネート提案フローの状態を持つコンポーネントです。フロー内の画面で共有し、フローを抜けると破棄されます。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 */
export function SuggestionFlowProvider({ children }: { children: ReactNode }) {
  const { items } = useMockStore();
  const [state, setState] = useState<SuggestionFlowState>(() => ({
    conditions: {
      day: 'today',
      // 普段の活動地域を初期値にし、毎回の入力を減らす（#2 §2.2）
      area: mockRegion,
      scene: 'work',
      wantItemIds: [],
      avoidItemIds: [],
    },
    proposalRound: 0,
    proposalIndex: 0,
    overrides: {},
    candidateRounds: {},
  }));

  const value = useMemo<SuggestionFlow>(() => {
    const { conditions } = state;
    const proposals = proposeOutfits(conditions, items, state.proposalRound);
    const proposal = proposals[Math.min(state.proposalIndex, proposals.length - 1)];
    const outfit = applyOverrides(proposal?.items ?? [], state.overrides, items);
    const candidates = proposeCandidates(conditions, items, state.candidateRounds).map((group) => {
      // 組み合わせに入っているアイテムは、候補の先頭に必ず表示する
      const current = outfit.find((item) => item.category === group.category);
      const others = group.items.filter((item) => item.id !== current?.id);
      return { ...group, items: [...(current ? [current] : []), ...others].slice(0, CANDIDATES_PER_CATEGORY) };
    });

    return {
      ...state,
      date: conditions.day === 'today' ? today() : addDays(today(), 1),
      forecast: mockForecasts[conditions.day],
      closetItems: items,
      proposals,
      outfit,
      candidates,
      setCondition: (key, next) =>
        setState((current) => ({ ...current, conditions: { ...current.conditions, [key]: next } })),
      startSuggestion: () =>
        setState((current) => ({
          ...current,
          proposalRound: 0,
          proposalIndex: 0,
          overrides: {},
          candidateRounds: {},
          result: undefined,
        })),
      selectProposal: (index) => setState((current) => ({ ...current, proposalIndex: index, overrides: {} })),
      toggleCandidate: (item) =>
        setState((current) => {
          const inOutfit = outfit.some((worn) => worn.id === item.id);
          return { ...current, overrides: { ...current.overrides, [item.category]: inOutfit ? null : item.id } };
        }),
      reshuffleCandidates: (category) =>
        setState((current) => ({
          ...current,
          candidateRounds: { ...current.candidateRounds, [category]: (current.candidateRounds[category] ?? 0) + 1 },
        })),
      decide: () =>
        setState((current) => ({
          ...current,
          result: { items: outfit, reason: suggestionReason(current.conditions, outfit), reproposals: 0 },
        })),
      repropose: (pattern, itemIds = []) =>
        setState((current) => {
          const previous = current.result;
          if (!previous) return current;
          let next: Item[];
          // 全体の再提案では、提案の画面に戻ったときも結果と同じ組み合わせが表示されるよう、提案の位置も合わせる
          let { proposalRound, proposalIndex, overrides } = current;
          if (pattern === 'all') {
            // コーディネート全体の再提案：直前の結果と違う組み合わせになるまで、次の提案を探す
            const key = (outfit: Item[]) => outfit.map((item) => item.id).join(',');
            const previousKey = key(previous.items);
            next = previous.items;
            for (
              let round = current.proposalRound + 1;
              round <= current.proposalRound + MAX_REPROPOSAL_ATTEMPTS;
              round += 1
            ) {
              const proposals = proposeOutfits(current.conditions, items, round);
              const index = proposals.findIndex((proposal) => key(proposal.items) !== previousKey);
              if (index >= 0) {
                next = proposals[index].items;
                proposalRound = round;
                proposalIndex = index;
                overrides = {};
                break;
              }
            }
          } else {
            // 特定のアイテムを変更：指定したアイテムを変える。維持：指定した以外のアイテムを変える
            const changeIds =
              pattern === 'change'
                ? itemIds
                : previous.items.map((item) => item.id).filter((id) => !itemIds.includes(id));
            next = replaceItems(current.conditions, items, previous.items, changeIds);
          }
          return {
            ...current,
            proposalRound,
            proposalIndex,
            overrides,
            result: {
              items: next,
              reason: suggestionReason(current.conditions, next),
              reproposals: previous.reproposals + 1,
            },
          };
        }),
    };
  }, [state, items]);

  return <SuggestionFlowContext.Provider value={value}>{children}</SuggestionFlowContext.Provider>;
}

/**
 * コーディネート提案フローの状態と操作を返します。SuggestionFlowProvider の中で使います。
 *
 * @returns フローの状態と操作
 * @throws Error SuggestionFlowProvider の外で使ったとき
 */
export function useSuggestionFlow() {
  const flow = useContext(SuggestionFlowContext);
  if (!flow) throw new Error('useSuggestionFlow は SuggestionFlowProvider の中で使う');
  return flow;
}
