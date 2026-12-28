/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, describeApiError, type ErrorDescription, jobErrorMessages, networkError } from '@cloop/api';
import { useState } from 'react';

import type { useApi } from '@/features/auth';
import type { ActiveRef } from '@/shared/hooks/useActive';
import { waitForJob } from '@/shared/lib/job';

import type { SuggestedItem, SuggestionRegeneration, SuggestionSet } from '../types';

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
 * 候補からの差し替えは、この画面の中だけで行います（提案結果は変えません）。
 *
 * @param api - API のクライアント
 * @param active - 画面を開いているか
 * @param events - 状態が変わったときに知らせる先
 * @returns 提案結果の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionResult(api: ReturnType<typeof useApi>, active: ActiveRef, events: ResultEvents) {
  const [set, setSet] = useState<SuggestionSet | null>(null);
  const [outfitIndex, setOutfitIndex] = useState(0);
  const [custom, setCustom] = useState<Record<number, SuggestedItem[]>>({});
  const [working, setWorking] = useState<'regenerate' | 'revert' | null>(null);
  const [error, setError] = useState<ErrorDescription | null>(null);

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
    setError(null);
    events.onShown(next);
  };

  /**
   * 失敗を出します。
   * 提案結果がなくなっていたら、条件の入力からやり直します。
   *
   * @param failure - API の失敗
   */
  const fail = (failure: ReturnType<typeof apiErrorOf>) => {
    if (failure.status !== 404) {
      setError(describeApiError(failure));
      return;
    }
    setSet(null);
    events.onGone();
  };

  /**
   * 操作を実行し、通信の失敗を出して、終わったら実行中を解きます。
   *
   * @param kind - 操作の種類
   * @param run - 操作
   */
  const perform = (kind: 'regenerate' | 'revert', run: () => Promise<void>) => {
    setWorking(kind);
    setError(null);
    void run()
      .catch(() => {
        if (active.current) setError(describeApiError(networkError()));
      })
      .finally(() => {
        if (active.current) setWorking(null);
      });
  };

  /**
   * 提案をし直し、出し直した提案結果を出します。
   *
   * @param body - し直しの条件
   */
  const regenerate = (body: SuggestionRegeneration) =>
    perform('regenerate', async () => {
      const accepted = await api.POST('/suggestion-regenerations/store', { body });
      if (!active.current) return;
      if (!accepted.data) return fail(apiErrorOf(accepted));
      const outcome = await waitForJob(
        api,
        accepted.data.job_id,
        () => active.current,
        jobErrorMessages.suggestion_failed,
      );
      if (!outcome.ok) {
        if (!outcome.cancelled) setError(outcome.error);
        return;
      }
      // カテゴリーの候補の出し直しでは、コーディネートは変わらないため、手動の差し替えも残す
      show(outcome.result as SuggestionSet, { index: body.pattern !== 'all', custom: body.pattern === 'category' });
    });

  /**
   * 提案のし直しを取り消し、前の提案結果に戻します。
   */
  const revert = () =>
    perform('revert', async () => {
      const reverted = await api.PATCH('/suggestions/revert');
      if (!active.current) return;
      if (reverted.error !== undefined) return fail(apiErrorOf(reverted));
      const current = await api.GET('/suggestions/current');
      if (!active.current) return;
      if (!current.data) return fail(apiErrorOf(current));
      show(current.data);
    });

  const outfits = set?.latest.outfits ?? [];
  const items = custom[outfitIndex] ?? outfits[outfitIndex]?.items ?? [];

  return {
    set,
    show,
    /** いまの提案結果を消します。 */
    clear: () => setSet(null),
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
    error,
    regenerate,
    revert,
  };
}
