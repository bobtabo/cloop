/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Region, Scene } from '@cloop/shared';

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

import { randomUUID } from 'expo-crypto';

import { router } from 'expo-router';

import { useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import type { PickedItem } from '@/features/closet';
import { useToast } from '@/shared/components';
import { useMounted } from '@/shared/hooks/useMounted';
import { useToday } from '@/shared/hooks/useToday';

import {
  EMPTY_EVALUATION,
  type EvaluationForm,
  MAX_WORN_ITEMS,
  toEvaluation,
  toWearInput,
  validateWearForm,
  type WearForm,
} from '../types';
import { useWearRecordSource } from './useWearRecordSource';

/** 入力に誤りがあるときの案内。 */
export const INPUT_ERROR = '入力内容に誤りがあります。各項目を確認してください。';

/**
 * アイテムの一覧で、アイテムを選ぶ・外すを切り替えます。
 *
 * @param items - 選んでいるアイテム
 * @param item - 切り替えるアイテム
 * @returns 切り替えた後のアイテム
 */
const toggled = (items: PickedItem[], item: PickedItem) =>
  items.some((value) => value.id === item.id) ? items.filter((value) => value.id !== item.id) : [...items, item];

/** 送る着用履歴 */
type WearRecordRequest = {
  /** 編集する着用履歴の ID（登録なら undefined） */
  id?: number;
  version: number;
  /** 登録の冪等キー（編集では null） */
  key: string | null;
  /** 着用情報と評価（編集では評価を送らない） */
  body: ReturnType<typeof toWearInput> & ReturnType<typeof toEvaluation> & { region: Region };
};

/**
 * 着用履歴を登録するか、着用情報を保存します。
 *
 * @param api - API のクライアント
 * @param request - 送る着用履歴
 * @returns 登録したときは着用履歴の ID、失敗したときは API の失敗
 */
async function sendWearRecord(
  api: ReturnType<typeof useApi>,
  { id, version, key, body }: WearRecordRequest,
): Promise<{ ok: true; id?: number } | { ok: false; error: ApiError }> {
  if (id !== undefined) {
    const { feeling: _feeling, satisfaction: _satisfaction, memo: _memo, ...wear } = body;
    const sent = await api.PUT('/wear-records/{id}/update', { params: { path: { id } }, body: { ...wear, version } });
    return sent.error === undefined ? { ok: true } : { ok: false, error: apiErrorOf(sent) };
  }
  const response = await api.POST('/wear-records/store', {
    params: { header: { [IDEMPOTENCY_KEY_HEADER]: key ?? randomUUID() } },
    body,
  });
  return response.data ? { ok: true, id: response.data.id } : { ok: false, error: apiErrorOf(response) };
}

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
  const isMounted = useMounted();
  const { state, form, setForm: setFormState, version, load, reload } = useWearRecordSource(id, today);
  const [evaluation, setEvaluationState] = useState<EvaluationForm>(EMPTY_EVALUATION);
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [error, setError] = useState<ErrorDescription | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'region' | 'items' | null>(null);
  const idempotencyKey = useRef<string | null>(null);

  /**
   * 着用情報の入力を変え、直した項目のエラーを消します（送っているあいだは変えません）。
   *
   * @param next - 新しい入力
   * @param fields - 変えた項目
   */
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

  /** 入力を確かめて、着用履歴を登録・保存します。 */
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
      const key = editing ? null : (idempotencyKey.current ??= randomUUID());
      const result = await sendWearRecord(api, { id, version, key, body: { ...input, ...toEvaluation(evaluation) } });
      if (!isMounted()) return;
      if (!result.ok) {
        setFieldErrors(result.error.errors);
        setError(describeApiError(result.error));
        // ほかで変わっていたら、最新を読み込み直す（入力は最新の内容に戻る）
        if (editing && result.error.status === 409) void load();
        return;
      }
      if (result.id === undefined) {
        showToast('着用情報を保存しました');
        router.back();
        return;
      }
      idempotencyKey.current = null;
      showToast('着用履歴に登録しました');
      router.replace({ pathname: '/wear/[id]', params: { id: String(result.id) } });
    } catch {
      if (isMounted()) setError(describeApiError(networkError()));
    } finally {
      if (isMounted()) setBusy(false);
    }
  };

  return {
    editing,
    state,
    reload,
    form,
    /**
     * 着用日を変えます。
     *
     * @param wornOn - 着用日
     */
    setWornOn: (wornOn: string) => change({ ...form, wornOn }, ['worn_on']),
    /**
     * 活動地域を変え、選ぶダイアログを閉じます。
     *
     * @param region - 活動地域
     */
    setRegion: (region: Region) => {
      change({ ...form, region }, ['region']);
      setDialog(null);
    },
    /**
     * 着用シーンを変えます。
     *
     * @param scene - 着用シーン（指定しないなら null）
     */
    setScene: (scene: Scene | null) => change({ ...form, scene }, ['scene']),
    /**
     * 着用したアイテムを、選ぶ・外すを切り替えます。
     *
     * @param item - アイテム
     */
    toggleItem: (item: PickedItem) => change({ ...form, items: toggled(form.items, item) }, ['item_ids']),
    maxItems: MAX_WORN_ITEMS,
    evaluation,
    /**
     * 評価の入力を変え、評価のエラーを消します（送っているあいだは変えません）。
     *
     * @param next - 新しい入力
     */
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
    /** 活動地域を選ぶダイアログを開きます（送っているあいだは開きません）。 */
    openRegion: () => {
      if (!busy) setDialog('region');
    },
    /** アイテムを選ぶダイアログを開きます（送っているあいだは開きません）。 */
    openItems: () => {
      if (!busy) setDialog('items');
    },
    /** 開いているダイアログを閉じます。 */
    closeDialog: () => setDialog(null),
    submit,
    /** 前の画面に戻ります。 */
    back: () => router.back(),
  };
}
