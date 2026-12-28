/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import {
  type ApiError,
  apiErrorOf,
  describeApiError,
  type ErrorDescription,
  type FieldError,
  IDEMPOTENCY_KEY_HEADER,
  networkError,
  validateSchema,
} from '@cloop/api';
import { formatSlashDate } from '@cloop/shared';
import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import type { PickedItem } from '@/features/closet';
import { useToast } from '@/shared/components';
import { useToday } from '@/shared/hooks/useToday';

import {
  EMPTY_EVALUATION,
  type EvaluationForm,
  MAX_WORN_ITEMS,
  type RegionCode,
  toEvaluation,
  toWearForm,
  toWearInput,
  validateWearForm,
  isRecordId,
  type WearForm,
  type WearRecord,
  type WearScene,
} from '../types';

/** 編集する着用履歴の読み込みの状態（登録では loaded から始める）。 */
type EditorState = { type: 'loading' } | { type: 'notFound' } | { type: 'error'; error: ApiError } | { type: 'loaded' };

/** 入力に誤りがあるときの案内。 */
export const INPUT_ERROR = '入力内容に誤りがあります。各項目を確認してください。';

/**
 * 着用履歴の登録・着用情報の編集の画面のロジックです（#3・#41）。
 * - 登録では、活動地域を利用設定の活動地域から始め、評価も一緒に送れます。
 *   冪等キーを付けて送り、同じ内容なら同じキーで送り直します
 * - 編集では、着用履歴を読み込んでバージョンを付けて送ります。
 *   ほかで変わっていたら（409）、最新を読み込み直します
 *
 * @param id - 編集する着用履歴の ID（登録なら undefined）
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useWearRecordEditor(id?: number) {
  const api = useApi();
  const today = useToday();
  const { showToast } = useToast();
  const editing = id !== undefined;
  const [state, setState] = useState<EditorState>(
    !editing ? { type: 'loaded' } : isRecordId(id) ? { type: 'loading' } : { type: 'notFound' },
  );
  const [form, setFormState] = useState<WearForm>({
    wornOn: formatSlashDate(today),
    region: null,
    scene: null,
    items: [],
  });
  const [evaluation, setEvaluationState] = useState<EvaluationForm>(EMPTY_EVALUATION);
  const [version, setVersion] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [error, setError] = useState<ErrorDescription | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'region' | 'items' | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const mounted = useRef({ current: true });

  /** 編集する着用履歴を読み込み、入力を最新にします。 */
  const load = useCallback(async () => {
    if (id === undefined) return;
    let next: EditorState;
    let record: WearRecord | null = null;
    try {
      const response = await api.GET('/wear-records/{id}', { params: { path: { id } } });
      if (response.data) {
        record = response.data;
        next = { type: 'loaded' };
      } else {
        const failure = apiErrorOf(response);
        next = failure.status === 404 ? { type: 'notFound' } : { type: 'error', error: failure };
      }
    } catch {
      next = { type: 'error', error: networkError() };
    }
    if (!mounted.current.current) return;
    if (record) {
      setFormState(toWearForm(record));
      setVersion(record.version);
    }
    setState(next);
  }, [api, id]);

  /**
   * 登録では、活動地域の既定値（利用設定）を読み込みます。
   * 読み込めなくても、選べば登録できます。
   */
  const loadRegion = useCallback(async () => {
    try {
      const settings = await api.GET('/settings');
      const region = settings.data?.region;
      if (mounted.current.current && region)
        setFormState((value) => (value.region ? value : { ...value, region: region as RegionCode }));
    } catch {
      // 読み込めなくても、活動地域を選べば登録できる
    }
  }, [api]);

  useEffect(() => {
    const state = mounted.current;
    state.current = true;
    // 描画を終えてから、編集では着用履歴を、登録では活動地域の既定値を読み込む
    const timer = setTimeout(() => void (id !== undefined ? load() : loadRegion()), 0);
    return () => {
      clearTimeout(timer);
      state.current = false;
    };
  }, [id, load, loadRegion]);

  const change = (next: WearForm, fields: readonly string[]) => {
    // 送っている間は変えない（結果が分からず同じ冪等キーで送り直すときに、別の登録にしないため）
    if (busy) return;
    setFormState(next);
    // 直した項目のエラーは消す
    setFieldErrors((errors) => errors.filter((value) => !fields.includes(value.field)));
    setError(null);
    // 内容を変えたら、新しい登録として送る
    idempotencyKey.current = null;
  };

  const submit = async () => {
    if (busy) return;
    const checkedEvaluation = editing ? null : validateSchema('WearEvaluation', toEvaluation(evaluation));
    const errors = [
      ...validateWearForm(form, today),
      ...(checkedEvaluation && !checkedEvaluation.ok ? checkedEvaluation.errors : []),
    ];
    setFieldErrors(errors);
    setError(null);
    if (errors.length > 0) {
      setError({ message: INPUT_ERROR, action: 'none' });
      return;
    }
    const input = { ...toWearInput(form), region: form.region! };
    setBusy(true);
    try {
      if (editing) {
        const sent = await api.PUT('/wear-records/{id}/update', {
          params: { path: { id } },
          body: { ...input, version },
        });
        if (!mounted.current.current) return;
        if (sent.error !== undefined) {
          const failure = apiErrorOf(sent);
          setFieldErrors(failure.errors);
          setError(describeApiError(failure));
          // ほかで変わっていたら、最新を読み込み直す（入力は最新の内容に戻る）
          if (failure.status === 409) void load();
          return;
        }
        showToast('着用情報を保存しました');
        router.back();
        return;
      }
      const key = (idempotencyKey.current ??= randomUUID());
      const response = await api.POST('/wear-records/store', {
        params: { header: { [IDEMPOTENCY_KEY_HEADER]: key } },
        body: { ...input, ...toEvaluation(evaluation) },
      });
      if (!mounted.current.current) return;
      if (!response.data) {
        const failure = apiErrorOf(response);
        setFieldErrors(failure.errors);
        setError(describeApiError(failure));
        return;
      }
      idempotencyKey.current = null;
      showToast('着用履歴に登録しました');
      router.replace({ pathname: '/wear/[id]', params: { id: String(response.data.id) } });
    } catch {
      if (mounted.current.current) setError(describeApiError(networkError()));
    } finally {
      if (mounted.current.current) setBusy(false);
    }
  };

  return {
    editing,
    state,
    reload: () => {
      if (!isRecordId(id)) return;
      setState({ type: 'loading' });
      void load();
    },
    form,
    setWornOn: (wornOn: string) => change({ ...form, wornOn }, ['worn_on']),
    setRegion: (region: RegionCode) => {
      change({ ...form, region }, ['region']);
      setDialog(null);
    },
    setScene: (scene: WearScene | null) => change({ ...form, scene }, ['scene']),
    toggleItem: (item: PickedItem) =>
      change(
        {
          ...form,
          items: form.items.some((value) => value.id === item.id)
            ? form.items.filter((value) => value.id !== item.id)
            : [...form.items, item],
        },
        ['item_ids'],
      ),
    maxItems: MAX_WORN_ITEMS,
    evaluation,
    setEvaluation: (next: EvaluationForm) => {
      if (busy) return;
      setEvaluationState(next);
      setFieldErrors((errors) => errors.filter((value) => !['feeling', 'satisfaction', 'memo'].includes(value.field)));
      setError(null);
      idempotencyKey.current = null;
    },
    fieldErrors,
    error,
    busy,
    dialog,
    openRegion: () => {
      if (!busy) setDialog('region');
    },
    openItems: () => {
      if (!busy) setDialog('items');
    },
    closeDialog: () => setDialog(null),
    submit,
    back: () => router.back(),
  };
}
