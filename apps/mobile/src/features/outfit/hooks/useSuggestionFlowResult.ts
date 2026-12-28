/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, describeApiError, type ErrorDescription, jobErrorMessages, networkError } from '@cloop/api';
import { useState } from 'react';

import type { useApi } from '@/features/auth';
import { waitForJob } from '@/shared/api/waitForJob';

import type { SuggestedItem, SuggestionRegeneration, SuggestionSet } from '../types';
import type { ChangeResult } from '../types/suggestion-flow';

/** 提案結果を出すときに、いまの選択を残すか */
type KeepOptions = { index?: boolean; custom?: boolean };

/** 提案結果の状態が変わったときに知らせる先 */
type ResultEvents = {
  /** 提案結果を出した */
  onShown: (set: SuggestionSet) => void;
  /** 提案結果がなくなっていた（保持期間が過ぎた等） */
  onGone: () => void;
};

/**
 * 提案結果と、案の選択・候補からの差し替え・再提案・元に戻すの操作を持ちます。
 * 候補からの差し替えは、アプリの中だけで行います（提案結果は変えません）。
 *
 * @param api - API のクライアント
 * @param isMounted - 画面を開いているか
 * @param events - 状態が変わったときに知らせる先
 * @returns 提案結果の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionFlowResult(
  api: ReturnType<typeof useApi>,
  isMounted: () => boolean,
  events: ResultEvents,
) {
  const [set, setSet] = useState<SuggestionSet | null>(null);
  const [outfitIndex, setOutfitIndex] = useState(0);
  const [custom, setCustom] = useState<Record<number, SuggestedItem[]>>({});
  const [working, setWorking] = useState<'regenerate' | 'revert' | null>(null);
  const [resultError, setResultError] = useState<ErrorDescription | null>(null);

  /**
   * 提案結果を出し、前回の提案結果として覚えさせます。
   *
   * @param next - 提案結果
   * @param keep - 選んでいるコーディネート・入れ替えを残すか
   */
  const show = (next: SuggestionSet, keep: KeepOptions = {}) => {
    setSet(next);
    if (!keep.custom) setCustom({});
    setOutfitIndex((index) => (keep.index && index < next.latest.outfits.length ? index : 0));
    setResultError(null);
    events.onShown(next);
  };

  /**
   * 再提案・元に戻すの失敗を、提案結果の画面に出すか、やり直しにします。
   *
   * @param error - API の失敗
   * @returns 操作の結果
   */
  const failChange = (error: ReturnType<typeof apiErrorOf>): ChangeResult => {
    if (error.status !== 404) {
      setResultError(describeApiError(error));
      return 'failed';
    }
    setSet(null);
    events.onGone();
    return 'gone';
  };

  /**
   * 操作を実行し、通信の失敗を出して、終わったら実行中を解きます。
   *
   * @param kind - 操作の種類
   * @param change - 操作
   * @returns 操作の結果
   */
  const perform = async (kind: 'regenerate' | 'revert', change: () => Promise<ChangeResult>): Promise<ChangeResult> => {
    if (working) return 'failed';
    setWorking(kind);
    setResultError(null);
    try {
      return await change();
    } catch {
      if (isMounted()) setResultError(describeApiError(networkError()));
      return 'failed';
    } finally {
      if (isMounted()) setWorking(null);
    }
  };

  /**
   * 提案をし直し、出し直した提案結果を出します。
   *
   * @param body - し直しの条件
   * @returns 変えられたか（ok）・提案結果がなくなっていたか（gone）・失敗したか（failed）
   */
  const regenerate = (body: SuggestionRegeneration) =>
    perform('regenerate', async () => {
      const accepted = await api.POST('/suggestion-regenerations/store', { body });
      if (!isMounted()) return 'failed';
      if (!accepted.data) return failChange(apiErrorOf(accepted));
      const outcome = await waitForJob(api, accepted.data.job_id, isMounted, jobErrorMessages.suggestion_failed);
      if (!isMounted()) return 'failed';
      if (!outcome.ok) {
        if (!outcome.cancelled) setResultError(outcome.error);
        return 'failed';
      }
      // カテゴリーの候補の出し直しでは、コーディネートは変わらないため、手動の差し替えも残す
      show(outcome.result as SuggestionSet, { index: body.pattern !== 'all', custom: body.pattern === 'category' });
      return 'ok';
    });

  /**
   * 提案のし直しを取り消し、前の提案結果に戻します。
   *
   * @returns 戻せたか（ok）・提案結果がなくなっていたか（gone）・失敗したか（failed）
   */
  const revert = () =>
    perform('revert', async () => {
      const reverted = await api.PATCH('/suggestions/revert');
      if (!isMounted()) return 'failed';
      if (reverted.error !== undefined) return failChange(apiErrorOf(reverted));
      const current = await api.GET('/suggestions/current');
      if (!isMounted()) return 'failed';
      if (!current.data) return failChange(apiErrorOf(current));
      show(current.data);
      return 'ok';
    });

  const outfits = set?.latest.outfits ?? [];
  const items = custom[outfitIndex] ?? outfits[outfitIndex]?.items ?? [];

  return {
    set,
    show,
    outfits,
    outfitIndex,
    selectOutfit: setOutfitIndex,
    outfit: outfits[outfitIndex],
    items,
    customized: custom[outfitIndex] !== undefined,
    // 初回の提案から変わっていれば、元に戻せる
    changed: set !== null && JSON.stringify(set.initial) !== JSON.stringify(set.latest),
    /**
     * 候補を選ぶと、同じカテゴリーのアイテム（重ね着で複数あるときは最初の 1 つ）と入れ替えます。
     * 選択中のものをもう一度選ぶと外します。
     *
     * @param item - 選んだ候補
     */
    toggleCandidate: (item: SuggestedItem) => {
      const replaced = items.findIndex((value) => value.category === item.category);
      const next = items.some((value) => value.id === item.id)
        ? items.filter((value) => value.id !== item.id)
        : replaced >= 0
          ? items.map((value, index) => (index === replaced ? item : value))
          : [...items, item];
      setCustom({ ...custom, [outfitIndex]: next });
    },
    /** 選んでいるコーディネートの入れ替えを消し、提案のときの内容に戻します。 */
    resetCustom: () => {
      const rest = { ...custom };
      delete rest[outfitIndex];
      setCustom(rest);
    },
    working,
    resultError,
    regenerate,
    revert,
  };
}
