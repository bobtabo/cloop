import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Item, ItemCategory } from '@/features/closet/types';
import { addDays, today } from '@/features/history/types/date';
import { useMockStore } from '@/mocks/MockStore';
import { mockForecasts, proposeCandidates, proposeOutfits, replaceItems, suggestionReason } from '@/mocks/suggestion';

import type { CandidateGroup, Proposal, ReproposalPattern, SuggestionConditions } from '../types';

/** 提案結果（#2 §2.4）。永続管理せず、フロー内だけで保持する（#2 §3.2） */
export type SuggestionResult = {
  items: Item[];
  reason: string;
  /** 再提案した回数（0 は初回の提案） */
  reproposals: number;
};

type SuggestionFlowState = {
  conditions: SuggestionConditions;
  /** アイテム候補の、カテゴリごとの出し直しの回数 */
  candidateRounds: Partial<Record<ItemCategory, number>>;
  /** アイテム候補から選んだアイテム（カテゴリごとに 1 つ） */
  selectedCandidates: Partial<Record<ItemCategory, string>>;
  /** 全身コーディネートの、全体を再提案した回数 */
  proposalRound: number;
  result?: SuggestionResult;
};

type SuggestionFlow = SuggestionFlowState & {
  /** 着用予定日（YYYY-MM-DD） */
  date: string;
  forecast: (typeof mockForecasts)[keyof typeof mockForecasts];
  closetItems: Item[];
  candidates: CandidateGroup[];
  proposals: Proposal[];
  setCondition: <K extends keyof SuggestionConditions>(key: K, value: SuggestionConditions[K]) => void;
  /** 提案をやり直す（候補・組み合わせ・結果を初期化する） */
  startSuggestion: () => void;
  reshuffleCandidates: (category: ItemCategory) => void;
  toggleCandidate: (category: ItemCategory, itemId: string) => void;
  decide: (items: Item[]) => void;
  repropose: (pattern: ReproposalPattern, itemIds?: string[]) => void;
};

const SuggestionFlowContext = createContext<SuggestionFlow | null>(null);

/** コーディネート提案フローの状態。フロー内の画面で共有し、フローを抜けると破棄される。 */
export function SuggestionFlowProvider({ children }: { children: ReactNode }) {
  const { items, settings } = useMockStore();
  const [state, setState] = useState<SuggestionFlowState>(() => ({
    conditions: {
      day: 'today',
      // 普段の活動地域を初期値にし、毎回の入力を減らす（#2 §2.2）
      area: settings.region,
      scene: '通勤・仕事',
      wantItemIds: [],
      avoidItemIds: [],
      method: 'candidates',
    },
    candidateRounds: {},
    selectedCandidates: {},
    proposalRound: 0,
  }));

  const value = useMemo<SuggestionFlow>(() => {
    const { conditions } = state;
    const proposals = proposeOutfits(conditions, items, state.proposalRound);

    return {
      ...state,
      date: conditions.day === 'today' ? today() : addDays(today(), 1),
      forecast: mockForecasts[conditions.day],
      closetItems: items,
      candidates: proposeCandidates(conditions, items, state.candidateRounds),
      proposals,
      setCondition: (key, next) =>
        setState((current) => ({ ...current, conditions: { ...current.conditions, [key]: next } })),
      startSuggestion: () =>
        setState((current) => ({
          ...current,
          candidateRounds: {},
          selectedCandidates: {},
          proposalRound: 0,
          result: undefined,
        })),
      reshuffleCandidates: (category) =>
        setState((current) => {
          const selectedCandidates = { ...current.selectedCandidates };
          delete selectedCandidates[category];
          return {
            ...current,
            candidateRounds: { ...current.candidateRounds, [category]: (current.candidateRounds[category] ?? 0) + 1 },
            selectedCandidates,
          };
        }),
      toggleCandidate: (category, itemId) =>
        setState((current) => {
          const selectedCandidates = { ...current.selectedCandidates };
          if (selectedCandidates[category] === itemId) delete selectedCandidates[category];
          else selectedCandidates[category] = itemId;
          return { ...current, selectedCandidates };
        }),
      decide: (outfit) =>
        setState((current) => ({
          ...current,
          result: { items: outfit, reason: suggestionReason(current.conditions, outfit), reproposals: 0 },
        })),
      repropose: (pattern, itemIds = []) =>
        setState((current) => {
          const previous = current.result;
          if (!previous) return current;
          let outfit: Item[];
          let proposalRound = current.proposalRound;
          if (pattern === 'all') {
            // コーディネート全体の再提案：直前の結果と違う組み合わせにする
            proposalRound += 1;
            outfit = proposeOutfits(current.conditions, items, proposalRound)[0].items;
          } else {
            // 特定のアイテムを変更：指定したアイテムを変える。維持：指定した以外のアイテムを変える
            const changeIds =
              pattern === 'change' ? itemIds : previous.items.map((item) => item.id).filter((id) => !itemIds.includes(id));
            outfit = replaceItems(current.conditions, items, previous.items, changeIds);
          }
          return {
            ...current,
            proposalRound,
            result: {
              items: outfit,
              reason: suggestionReason(current.conditions, outfit),
              reproposals: previous.reproposals + 1,
            },
          };
        }),
    };
  }, [state, items]);

  return <SuggestionFlowContext.Provider value={value}>{children}</SuggestionFlowContext.Provider>;
}

export function useSuggestionFlow() {
  const flow = useContext(SuggestionFlowContext);
  if (!flow) throw new Error('useSuggestionFlow は SuggestionFlowProvider の中で使う');
  return flow;
}
