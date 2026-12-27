/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import {
  apiErrorOf,
  createIdempotencyKey,
  describeApiError,
  type ErrorDescription,
  type FieldError,
  IDEMPOTENCY_KEY_HEADER,
  jobErrorMessages,
  networkError,
  validateSchema,
} from '@cloop/api';
import { addDays, compareDates, today } from '@cloop/shared';
import { useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import type { RegionCode } from '@/features/weather';
import { useToday } from '@/shared/hooks/useToday';
import { waitForJob } from '@/shared/lib/job';

import type {
  FeelingCode,
  PickedItem,
  SceneCode,
  SuggestedItem,
  SuggestionRegeneration,
  SuggestionSet,
} from '../types';

/** 着用したい・避けたいアイテムを選べる数（提案の API の上限）。 */
export const MAX_PICKED_ITEMS = 10;

/** 提案の流れの段階（#41。条件 → 提案中 → 提案結果 → 着用履歴の登録 → 登録完了）。 */
export type SuggestionStep = 'condition' | 'suggesting' | 'result' | 'record' | 'recorded';

/** 着用予定日（今日・明日）。 */
export type TargetDay = 'today' | 'tomorrow';

/** 着用履歴の登録で入力する評価。 */
export type RecordForm = { feeling: FeelingCode | null; satisfaction: number | null; memo: string };

const EMPTY_RECORD: RecordForm = { feeling: null, satisfaction: null, memo: '' };

const SUGGESTION_GONE = 'これまでの提案結果が見つかりませんでした。もう一度提案してください。';

/** 提案の流れの状態と操作。 */
export type SuggestionFlow = ReturnType<typeof useSuggestion>;

/**
 * コーディネート提案・再提案と、提案結果からの着用履歴の登録の流れの状態を持ちます（#2・#41）。
 *
 * - 提案・再提案はジョブとして登録し、完了するまで状態を問い合わせます（#13）
 * - カテゴリー別の候補からの差し替えは、この画面の中だけで行います（提案結果は変えない）
 * - 着用履歴の登録は冪等キーを付けて送り、登録できるまでは同じキーで送り直します
 *
 * @returns 状態と操作
 */
export function useSuggestion() {
  const api = useApi();
  const [step, setStep] = useState<SuggestionStep>('condition');
  const [notice, setNotice] = useState<string | null>(null);
  // 条件
  const [day, setDay] = useState<TargetDay>('today');
  const [region, setRegion] = useState<RegionCode | null>(null);
  const [scene, setScene] = useState<SceneCode | null>(null);
  const [wanted, setWanted] = useState<PickedItem[]>([]);
  const [avoided, setAvoided] = useState<PickedItem[]>([]);
  const [previous, setPrevious] = useState<SuggestionSet | null>(null);
  // 提案中
  const [suggestError, setSuggestError] = useState<ErrorDescription | null>(null);
  // 提案結果
  const [set, setSet] = useState<SuggestionSet | null>(null);
  const [outfitIndex, setOutfitIndex] = useState(0);
  const [custom, setCustom] = useState<Record<number, SuggestedItem[]>>({});
  const [working, setWorking] = useState<'regenerate' | 'revert' | null>(null);
  const [resultError, setResultError] = useState<ErrorDescription | null>(null);
  // 着用履歴の登録
  const [record, setRecordState] = useState<RecordForm>(EMPTY_RECORD);
  const [recordErrors, setRecordErrors] = useState<FieldError[]>([]);
  const [recording, setRecording] = useState(false);
  const [recordError, setRecordError] = useState<ErrorDescription | null>(null);
  const active = useRef(true);
  // 結果が分からないまま送り直すときに使う冪等キー
  const idempotencyKey = useRef<string | null>(null);
  // いまの評価の入力欄を作ったときの服装（もう一度開いたときに、入力と冪等キーを残すか決める）
  const recordFor = useRef<string | null>(null);

  useEffect(() => {
    active.current = true;
    // 活動地域の既定値（利用設定）と、続きを見られる前回の提案結果
    void (async () => {
      try {
        // 片方を読み込めなくても、もう片方は使う
        const [settings, current] = await Promise.allSettled([api.GET('/settings'), api.GET('/suggestions/current')]);
        if (!active.current) return;
        const region = settings.status === 'fulfilled' ? settings.value.data?.region : null;
        if (region) setRegion((value) => value ?? (region as RegionCode));
        const set = current.status === 'fulfilled' ? current.value.data : undefined;
        if (set && compareDates(set.condition.target_date, today()) >= 0) setPrevious((value) => value ?? set);
      } catch {
        // 読み込めなくても、条件を入力して提案できる
      }
    })();
    return () => {
      active.current = false;
    };
  }, [api]);

  // 画面を開いたまま日付が変わっても、新しい日付で提案する
  const currentDay = useToday();
  const targetDate = day === 'today' ? currentDay : addDays(currentDay, 1);

  const showSet = (next: SuggestionSet, keep: { index?: boolean; custom?: boolean } = {}) => {
    setSet(next);
    // 条件に戻ったときに開ける前回の提案結果も、いまの結果にする
    setPrevious(next);
    if (!keep.custom) setCustom({});
    setOutfitIndex((index) => (keep.index && index < next.latest.outfits.length ? index : 0));
    setResultError(null);
    setStep('result');
  };

  /** 提案結果がなくなっていたら、条件の入力からやり直します。 */
  const startOver = (message: string | null) => {
    setSet(null);
    setPrevious(null);
    setNotice(message);
    setStep('condition');
  };

  const suggest = () => {
    if (!region) return;
    setNotice(null);
    setSuggestError(null);
    setStep('suggesting');
    void (async () => {
      try {
        const accepted = await api.POST('/suggestions/store', {
          body: {
            target_date: targetDate,
            region,
            scene,
            wanted_item_ids: wanted.map((item) => item.id),
            avoided_item_ids: avoided.map((item) => item.id),
          },
        });
        if (!active.current) return;
        if (!accepted.data) {
          setSuggestError(describeApiError(apiErrorOf(accepted)));
          return;
        }
        const outcome = await waitForJob(
          api,
          accepted.data.job_id,
          () => active.current,
          jobErrorMessages.suggestion_failed,
        );
        if (!outcome.ok) {
          if (!outcome.cancelled) setSuggestError(outcome.error);
          return;
        }
        showSet(outcome.result as SuggestionSet);
      } catch {
        if (active.current) setSuggestError(describeApiError(networkError()));
      }
    })();
  };

  const regenerate = (body: SuggestionRegeneration) => {
    setWorking('regenerate');
    setResultError(null);
    void (async () => {
      try {
        const accepted = await api.POST('/suggestion-regenerations/store', { body });
        if (!active.current) return;
        if (!accepted.data) {
          const error = apiErrorOf(accepted);
          if (error.status === 404) startOver(SUGGESTION_GONE);
          else setResultError(describeApiError(error));
          return;
        }
        const outcome = await waitForJob(
          api,
          accepted.data.job_id,
          () => active.current,
          jobErrorMessages.suggestion_failed,
        );
        if (!outcome.ok) {
          if (!outcome.cancelled) setResultError(outcome.error);
          return;
        }
        // カテゴリーの候補の出し直しでは、コーディネートは変わらないため、手動の差し替えも残す
        showSet(outcome.result as SuggestionSet, {
          index: body.pattern !== 'all',
          custom: body.pattern === 'category',
        });
      } catch {
        if (active.current) setResultError(describeApiError(networkError()));
      } finally {
        if (active.current) setWorking(null);
      }
    })();
  };

  const revert = () => {
    setWorking('revert');
    setResultError(null);
    void (async () => {
      try {
        const reverted = await api.PATCH('/suggestions/revert');
        if (!active.current) return;
        if (reverted.error !== undefined) {
          const error = apiErrorOf(reverted);
          if (error.status === 404) startOver(SUGGESTION_GONE);
          else setResultError(describeApiError(error));
          return;
        }
        const current = await api.GET('/suggestions/current');
        if (!active.current) return;
        if (!current.data) {
          const error = apiErrorOf(current);
          if (error.status === 404) startOver(SUGGESTION_GONE);
          else setResultError(describeApiError(error));
          return;
        }
        showSet(current.data);
      } catch {
        if (active.current) setResultError(describeApiError(networkError()));
      } finally {
        if (active.current) setWorking(null);
      }
    })();
  };

  const outfits = set?.latest.outfits ?? [];
  const outfit = outfits[outfitIndex];
  const items = custom[outfitIndex] ?? outfit?.items ?? [];
  const customized = custom[outfitIndex] !== undefined;
  // 初回の提案から変わっていれば、元に戻せる
  const changed = set !== null && JSON.stringify(set.initial) !== JSON.stringify(set.latest);
  // 着用日は今日以前に限るため、明日の提案は明日になってから記録する
  const canRecord = set !== null && compareDates(set.condition.target_date, currentDay) <= 0 && items.length > 0;

  /**
   * 候補を選ぶと、同じカテゴリーのアイテム（重ね着で複数あるときは最初の 1 つ）と入れ替えます。
   * 選択中のものをもう一度選ぶと外します。
   */
  const toggleCandidate = (item: SuggestedItem) => {
    const replaced = items.findIndex((value) => value.category === item.category);
    const next = items.some((value) => value.id === item.id)
      ? items.filter((value) => value.id !== item.id)
      : replaced >= 0
        ? items.map((value, index) => (index === replaced ? item : value))
        : [...items, item];
    setCustom({ ...custom, [outfitIndex]: next });
  };

  const resetCustom = () => {
    const rest = { ...custom };
    delete rest[outfitIndex];
    setCustom(rest);
  };

  const startRecord = () => {
    if (!canRecord) return;
    // 登録する内容（着用日・活動地域・シーン・アイテム）が同じままもう一度開いたときは、
    // 入力した評価と、結果の分からない登録の冪等キーを残す（二重に登録しないため）
    const outfitKey = JSON.stringify(wearOf(set, items));
    if (recordFor.current !== outfitKey) {
      setRecordState(EMPTY_RECORD);
      setRecordErrors([]);
      setRecordError(null);
      idempotencyKey.current = null;
      recordFor.current = outfitKey;
    }
    setStep('record');
  };

  const setRecord = (next: RecordForm) => {
    setRecordState(next);
    // 内容を変えたら、新しい登録として送る
    idempotencyKey.current = null;
  };

  const submitRecord = () => {
    if (!set) return;
    const body = {
      ...wearOf(set, items),
      feeling: record.feeling,
      satisfaction: record.satisfaction,
      memo: record.memo.trim() === '' ? null : record.memo,
    };
    const checked = validateSchema('WearRecordCreate', body);
    setRecordErrors(checked.ok ? [] : checked.errors);
    setRecordError(null);
    if (!checked.ok) return;
    const key = (idempotencyKey.current ??= createIdempotencyKey());
    setRecording(true);
    void (async () => {
      try {
        const response = await api.POST('/wear-records/store', {
          params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
          body,
        });
        if (!active.current) return;
        if (!response.data) {
          const error = apiErrorOf(response);
          setRecordErrors(error.errors);
          setRecordError(describeApiError(error));
          return;
        }
        // 登録できたら、次は新しい登録として送る。失敗したときは、送り直しても二重に登録しないよう同じキーを使う
        idempotencyKey.current = null;
        recordFor.current = null;
        setStep('recorded');
      } catch {
        if (active.current) setRecordError(describeApiError(networkError()));
      } finally {
        if (active.current) setRecording(false);
      }
    })();
  };

  const toggle = (list: PickedItem[], item: PickedItem) =>
    list.some((value) => value.id === item.id)
      ? list.filter((value) => value.id !== item.id)
      : list.length >= MAX_PICKED_ITEMS
        ? list
        : [...list, item];

  return {
    step,
    notice,
    // 条件
    day,
    setDay,
    targetDate,
    region,
    setRegion,
    scene,
    setScene,
    wanted,
    toggleWanted: (item: PickedItem) => setWanted((list) => toggle(list, item)),
    avoided,
    toggleAvoided: (item: PickedItem) => setAvoided((list) => toggle(list, item)),
    previous,
    showPrevious: () => previous && showSet(previous),
    suggest,
    // 提案中
    suggestError,
    // 提案結果
    set,
    outfits,
    outfitIndex,
    selectOutfit: setOutfitIndex,
    outfit,
    items,
    customized,
    changed,
    toggleCandidate,
    resetCustom,
    working,
    resultError,
    regenerate,
    revert,
    canRecord,
    // 着用履歴の登録
    startRecord,
    record,
    setRecord,
    recordErrors,
    recording,
    recordError,
    submitRecord,
    goTo: setStep,
  };
}

/**
 * 提案結果から、着用履歴に登録する着用の内容（評価を除く）を作ります。
 *
 * @param set - 提案結果
 * @param items - 着用するアイテム（差し替えたあとのもの）
 * @returns 着用日・活動地域・シーン・アイテムの ID
 */
function wearOf(set: SuggestionSet, items: readonly SuggestedItem[]) {
  return {
    worn_on: set.condition.target_date,
    region: set.condition.region ?? set.weather.region,
    scene: set.condition.scene ?? null,
    item_ids: items.map((item) => item.id),
  };
}
