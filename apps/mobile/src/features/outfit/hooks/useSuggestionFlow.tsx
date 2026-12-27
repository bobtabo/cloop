/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import {
  apiErrorOf,
  describeApiError,
  type ErrorDescription,
  type FieldError,
  IDEMPOTENCY_KEY_HEADER,
  jobErrorMessages,
  networkError,
  validateSchema,
} from '@cloop/api';
import { addDays, compareDates } from '@cloop/shared';
import { randomUUID } from 'expo-crypto';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import type { Satisfaction, WearFeeling } from '@/features/history/types';
import { waitForJob } from '@/shared/api/waitForJob';
import { useToday } from '@/shared/hooks/useToday';

import {
  MAX_PICKED_ITEMS,
  type PickedItem,
  type RegionCode,
  type SceneCode,
  type SuggestedItem,
  type SuggestionDay,
  type SuggestionPhase,
  type SuggestionRegeneration,
  type SuggestionSet,
} from '../types';

/** 提案がなくなっていた（保持期間が過ぎた等）ときの案内。 */
export const SUGGESTION_GONE = 'これまでの提案結果が見つかりませんでした。もう一度提案してください。';

/** 提案の状態。 */
export type SuggestState =
  | { type: 'idle' }
  | { type: 'running'; phase: SuggestionPhase }
  | { type: 'failed'; error: ErrorDescription }
  | { type: 'done' };

/** 着用履歴の登録で入力する評価（すべて任意）。 */
export type RecordForm = { feeling: WearFeeling | null; satisfaction: Satisfaction | null; memo: string };

const EMPTY_RECORD: RecordForm = { feeling: null, satisfaction: null, memo: '' };

/** 再提案・元に戻すの結果。gone なら提案結果がなくなっていたため、条件の入力からやり直す。 */
export type ChangeResult = 'ok' | 'gone' | 'failed';

/**
 * コーディネート提案の流れの状態と操作を作ります（#2・#41）。
 *
 * - 提案・再提案はジョブとして登録し、完了するまで状態を問い合わせます（#13）
 * - カテゴリー別の候補からの差し替えは、アプリの中だけで行います（提案結果は変えない）
 * - 着用履歴の登録は冪等キーを付けて送り、登録できるまでは同じキーで送り直します
 *
 * @returns 状態と操作
 */
function useSuggestionFlowState() {
  const api = useApi();
  const [notice, setNotice] = useState<string | null>(null);
  // 条件
  const [day, setDay] = useState<SuggestionDay>('today');
  const [region, setRegion] = useState<RegionCode | null>(null);
  const [scene, setScene] = useState<SceneCode | null>(null);
  const [wanted, setWanted] = useState<PickedItem[]>([]);
  const [avoided, setAvoided] = useState<PickedItem[]>([]);
  const [previous, setPrevious] = useState<SuggestionSet | null>(null);
  // クローゼットにアイテムが無いか（読み込むまでは null）
  const [closetEmpty, setClosetEmpty] = useState<boolean | null>(null);
  // 提案中
  const [suggestion, setSuggestion] = useState<SuggestState>({ type: 'idle' });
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
  const mounted = useRef({ current: true });
  // 提案の実行ごとに増やし、やめた・やり直した提案の結果を使わない
  const run = useRef({ current: 0 });
  // 結果が分からないまま送り直すときに使う冪等キー
  const idempotencyKey = useRef<string | null>(null);
  // いまの評価の入力欄を作ったときの服装（もう一度開いたときに、入力と冪等キーを残すか決める）
  const recordFor = useRef<string | null>(null);

  useEffect(() => {
    const state = mounted.current;
    const runs = run.current;
    state.current = true;
    // 活動地域の既定値（利用設定）と、続きを見られる前回の提案結果
    void (async () => {
      // 片方を読み込めなくても、もう片方は使う
      const [settings, current, closet] = await Promise.allSettled([
        api.GET('/settings'),
        api.GET('/suggestions/current'),
        api.GET('/items', { params: { query: { limit: 1 } } }),
      ]);
      if (!state.current) return;
      // アイテムが無ければ提案できないため、登録を案内する（読み込めなければ、提案は送れるようにする）
      const page = closet.status === 'fulfilled' ? closet.value.data : undefined;
      if (page) setClosetEmpty(page.items.length === 0);
      const saved = settings.status === 'fulfilled' ? settings.value.data?.region : null;
      if (saved) setRegion((value) => value ?? (saved as RegionCode));
      const found = current.status === 'fulfilled' ? current.value.data : undefined;
      if (found) setPrevious((value) => value ?? found);
    })();
    return () => {
      state.current = false;
      runs.current++;
    };
  }, [api]);

  // 画面を開いたまま日付が変わっても、新しい日付で提案する
  const currentDay = useToday();
  const targetDate = day === 'today' ? currentDay : addDays(currentDay, 1);
  // 前回の提案結果は、着用予定日が過ぎていなければ続きを見られる
  const continuable = previous !== null && compareDates(previous.condition.target_date, currentDay) >= 0;

  const showSet = (next: SuggestionSet, keep: { index?: boolean; custom?: boolean } = {}) => {
    setSet(next);
    // 条件に戻ったときに開ける前回の提案結果も、いまの結果にする
    setPrevious(next);
    if (!keep.custom) setCustom({});
    setOutfitIndex((index) => (keep.index && index < next.latest.outfits.length ? index : 0));
    setResultError(null);
  };

  /** 提案結果がなくなっていたら、条件の入力からやり直します。 */
  const startOver = () => {
    setSet(null);
    setPrevious(null);
    setNotice(SUGGESTION_GONE);
    setSuggestion({ type: 'idle' });
  };

  const suggest = () => {
    if (!region) return;
    const current = ++run.current.current;
    const isCurrent = () => mounted.current.current && current === run.current.current;
    setNotice(null);
    setSuggestion({ type: 'running', phase: 'send' });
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
        if (!isCurrent()) return;
        if (!accepted.data) {
          setSuggestion({ type: 'failed', error: describeApiError(apiErrorOf(accepted)) });
          return;
        }
        setSuggestion({ type: 'running', phase: 'suggest' });
        const outcome = await waitForJob(api, accepted.data.job_id, isCurrent, jobErrorMessages.suggestion_failed);
        if (!isCurrent()) return;
        if (!outcome.ok) {
          if (!outcome.cancelled) setSuggestion({ type: 'failed', error: outcome.error });
          return;
        }
        showSet(outcome.result as SuggestionSet);
        setSuggestion({ type: 'done' });
      } catch {
        if (isCurrent()) setSuggestion({ type: 'failed', error: describeApiError(networkError()) });
      }
    })();
  };

  /** 再提案・元に戻すの失敗を、提案結果の画面に出すか、やり直しにします。 */
  const failChange = (error: ReturnType<typeof apiErrorOf>): ChangeResult => {
    if (error.status === 404) {
      startOver();
      return 'gone';
    }
    setResultError(describeApiError(error));
    return 'failed';
  };

  const regenerate = async (body: SuggestionRegeneration): Promise<ChangeResult> => {
    if (working) return 'failed';
    setWorking('regenerate');
    setResultError(null);
    const isMounted = () => mounted.current.current;
    try {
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
      showSet(outcome.result as SuggestionSet, { index: body.pattern !== 'all', custom: body.pattern === 'category' });
      return 'ok';
    } catch {
      if (isMounted()) setResultError(describeApiError(networkError()));
      return 'failed';
    } finally {
      if (isMounted()) setWorking(null);
    }
  };

  const revert = async (): Promise<ChangeResult> => {
    if (working) return 'failed';
    setWorking('revert');
    setResultError(null);
    const isMounted = () => mounted.current.current;
    try {
      const reverted = await api.PATCH('/suggestions/revert');
      if (!isMounted()) return 'failed';
      if (reverted.error !== undefined) return failChange(apiErrorOf(reverted));
      const current = await api.GET('/suggestions/current');
      if (!isMounted()) return 'failed';
      if (!current.data) return failChange(apiErrorOf(current));
      showSet(current.data);
      return 'ok';
    } catch {
      if (isMounted()) setResultError(describeApiError(networkError()));
      return 'failed';
    } finally {
      if (isMounted()) setWorking(null);
    }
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

  /** 着用履歴の登録を始めます。登録する服装が前と同じなら、入力した評価と冪等キーを残します。 */
  const startRecord = () => {
    if (!set || !canRecord) return false;
    const outfitKey = JSON.stringify(wearOf(set, items));
    if (recordFor.current !== outfitKey) {
      setRecordState(EMPTY_RECORD);
      setRecordErrors([]);
      idempotencyKey.current = null;
      recordFor.current = outfitKey;
    }
    setRecordError(null);
    return true;
  };

  const setRecord = (next: RecordForm) => {
    // 送っているあいだは変えない（結果の分からない登録を、同じキーで送り直せるようにする）
    if (recording) return;
    // 直した項目のエラーは消す
    setRecordErrors((errors) =>
      errors.filter((error) => {
        const field = error.field as keyof RecordForm;
        return !(field in next) || next[field] === record[field];
      }),
    );
    setRecordState(next);
    // 内容を変えたら、新しい登録として送る
    idempotencyKey.current = null;
    setRecordError(null);
  };

  const submitRecord = async (): Promise<boolean> => {
    if (!set || recording) return false;
    const body = {
      ...wearOf(set, items),
      feeling: record.feeling,
      satisfaction: record.satisfaction,
      memo: record.memo.trim() || null,
    };
    const checked = validateSchema('WearRecordCreate', body);
    setRecordErrors(checked.ok ? [] : checked.errors);
    setRecordError(null);
    if (!checked.ok) return false;
    const key = (idempotencyKey.current ??= randomUUID());
    setRecording(true);
    try {
      const response = await api.POST('/wear-records/store', {
        params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
        body,
      });
      if (!mounted.current.current) return false;
      if (!response.data) {
        const error = apiErrorOf(response);
        setRecordErrors(error.errors);
        setRecordError(describeApiError(error));
        return false;
      }
      // 登録できたら、次は新しい登録として送る。失敗したときは、送り直しても二重に登録しないよう同じキーを使う
      idempotencyKey.current = null;
      recordFor.current = null;
      return true;
    } catch {
      if (mounted.current.current) setRecordError(describeApiError(networkError()));
      return false;
    } finally {
      if (mounted.current.current) setRecording(false);
    }
  };

  const toggle = (list: PickedItem[], item: PickedItem) =>
    list.some((value) => value.id === item.id)
      ? list.filter((value) => value.id !== item.id)
      : list.length >= MAX_PICKED_ITEMS
        ? list
        : [...list, item];

  return {
    notice,
    // 条件
    day,
    setDay,
    targetDate,
    currentDay,
    region,
    setRegion,
    scene,
    setScene,
    wanted,
    toggleWanted: (item: PickedItem) => setWanted((list) => toggle(list, item)),
    avoided,
    toggleAvoided: (item: PickedItem) => setAvoided((list) => toggle(list, item)),
    /** 続きを見られる前回の提案結果 */
    previous: continuable ? previous : null,
    showPrevious: () => {
      if (!continuable) return false;
      setNotice(null);
      showSet(previous);
      return true;
    },
    /** クローゼットにアイテムが無い（提案できない） */
    closetEmpty: closetEmpty === true,
    // 提案中
    suggestion,
    suggest,
    /** 前の提案の終わった状態を消す（提案中の画面を開く前に呼び、前の結果に進まないようにする） */
    resetSuggestion: () => {
      run.current.current++;
      setSuggestion({ type: 'idle' });
    },
    /** 提案を待つのをやめる（画面を離れたとき） */
    cancelSuggest: () => {
      run.current.current++;
      setSuggestion({ type: 'idle' });
    },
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

/** 提案の流れの状態と操作。 */
export type SuggestionFlow = ReturnType<typeof useSuggestionFlowState>;

const SuggestionFlowContext = createContext<SuggestionFlow | null>(null);

/**
 * コーディネート提案フローの状態を持つコンポーネントです。フロー内の画面で共有し、フローを抜けると破棄されます。
 *
 * @param props - 中に表示する画面
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SuggestionFlowProvider({ children }: { children: ReactNode }) {
  const flow = useSuggestionFlowState();
  return <SuggestionFlowContext.Provider value={flow}>{children}</SuggestionFlowContext.Provider>;
}

/**
 * コーディネート提案フローの状態と操作を返します。SuggestionFlowProvider の中で使います。
 *
 * @returns フローの状態と操作
 * @throws Error SuggestionFlowProvider の外で使ったとき
 */
export function useSuggestionFlow(): SuggestionFlow {
  const flow = useContext(SuggestionFlowContext);
  if (!flow) throw new Error('useSuggestionFlow は SuggestionFlowProvider の中で使う');
  return flow;
}
