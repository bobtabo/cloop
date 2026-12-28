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
  networkError,
  validateSchema,
} from '@cloop/api';
import { router } from 'expo-router';
import { useState } from 'react';

import { useApi } from '@/features/auth';
import { useToast } from '@/shared/components';
import { useMounted } from '@/shared/hooks/useMounted';

import { EMPTY_EVALUATION, type EvaluationForm, toEvaluation, toEvaluationForm, type WearRecord } from '../types';
import { useWearRecordLoader } from './useWearRecordLoader';

/** 着用履歴の読み込みの状態。 */
export type WearRecordState =
  | { type: 'loading' }
  | { type: 'notFound' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; record: WearRecord };

/** 開いているダイアログ。 */
export type WearRecordDialog = 'evaluation' | 'delete' | null;

/**
 * 評価の項目のエラーから、直した項目のものを除きます。
 *
 * @param errors - 項目のエラー
 * @param before - 直す前の評価
 * @param after - 直した後の評価
 * @returns 直していない項目のエラー
 */
const withoutFixed = (errors: FieldError[], before: EvaluationForm, after: EvaluationForm) =>
  errors.filter((error) => {
    const field = error.field as keyof EvaluationForm;
    return !(field in after) || after[field] === before[field];
  });

/**
 * 着用履歴詳細のロジックです。
 * 評価の登録・編集、削除を行い、着用情報の編集の画面を開きます。
 * 更新・削除はバージョンを付けて送り、ほかの端末で変わっていたら（409）最新を読み込み直します。
 *
 * @param id - 着用履歴の ID
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useWearRecord(id: number) {
  const api = useApi();
  const { showToast } = useToast();
  const isMounted = useMounted();
  const { state, refresh, reload } = useWearRecordLoader(id);
  const [dialog, setDialog] = useState<WearRecordDialog>(null);
  const [evaluation, setEvaluationState] = useState<EvaluationForm>(EMPTY_EVALUATION);
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [busy, setBusy] = useState<'evaluation' | 'delete' | null>(null);
  const [actionError, setActionError] = useState<ErrorDescription | null>(null);

  const record = state.type === 'loaded' ? state.record : null;
  const path = { params: { path: { id } } };

  /**
   * 送った操作の失敗を出します。
   * ほかで変わっていた・なくなっていたら、最新を読み込み直します。
   *
   * @param error - API の失敗
   */
  const fail = (error: ApiError) => {
    setFieldErrors(error.errors);
    setActionError(describeApiError(error));
    if (error.status !== 404 && error.status !== 409) return;
    // 409 では評価の入力も最新の内容にして、ほかで変えた評価を見てから保存し直せるようにする
    void refresh().then((latest) => {
      if (error.status === 409 && latest && isMounted()) setEvaluationState(toEvaluationForm(latest));
    });
  };

  /**
   * 操作を送り、失敗を出して、終わったら処理中を解きます。
   *
   * @param kind - 操作の種類
   * @param request - 送る処理
   * @param onDone - 送れたときの処理
   */
  const send = async (
    kind: 'evaluation' | 'delete',
    request: () => Promise<Parameters<typeof apiErrorOf>[0]>,
    onDone: () => Promise<void> | void,
  ) => {
    setBusy(kind);
    try {
      const sent = await request();
      if (!isMounted()) return;
      if (sent.error !== undefined) return fail(apiErrorOf(sent));
      await onDone();
    } catch {
      if (isMounted()) setActionError(describeApiError(networkError()));
    } finally {
      if (isMounted()) setBusy(null);
    }
  };

  return {
    state,
    reload,
    dialog,
    busy,
    actionError,
    /** 評価の入力 */
    evaluation,
    /**
     * 評価の入力を変え、直した項目のエラーを消します。
     *
     * @param next - 新しい入力
     */
    setEvaluation: (next: EvaluationForm) => {
      setFieldErrors((errors) => withoutFixed(errors, evaluation, next));
      setEvaluationState(next);
      setActionError(null);
    },
    fieldErrors,
    /** いまの評価から入力を作り、評価のダイアログを開きます。 */
    openEvaluation: () => {
      if (!record) return;
      setEvaluationState(toEvaluationForm(record));
      setFieldErrors([]);
      setActionError(null);
      setDialog('evaluation');
    },
    /** 評価の入力を確かめて保存します。 */
    saveEvaluation: async () => {
      if (!record || busy) return;
      const body = toEvaluation(evaluation);
      const checked = validateSchema('WearEvaluation', body);
      setFieldErrors(checked.ok ? [] : checked.errors);
      setActionError(null);
      if (!checked.ok) return;
      await send(
        'evaluation',
        () => api.PUT('/wear-records/{id}/evaluation/update', { ...path, body: { ...body, version: record.version } }),
        async () => {
          await refresh();
          setDialog(null);
          showToast('評価を保存しました');
        },
      );
    },
    /** 削除の確認を開きます。 */
    openDelete: () => {
      setActionError(null);
      setDialog('delete');
    },
    /** 着用履歴を削除し、前の画面に戻ります。 */
    remove: async () => {
      if (!record || busy) return;
      setActionError(null);
      await send(
        'delete',
        () => api.DELETE('/wear-records/{id}/delete', { ...path, body: { version: record.version } }),
        () => {
          setDialog(null);
          showToast('着用履歴を削除しました');
          router.back();
        },
      );
    },
    /** 開いているダイアログを閉じます（処理中は閉じません）。 */
    closeDialog: () => {
      if (!busy) setDialog(null);
    },
    /** 着用情報の編集を開きます。 */
    openEdit: () => router.push({ pathname: '/wear/edit', params: { id: String(id) } }),
    /**
     * アイテム詳細を開きます（クローゼットに残っているアイテムだけ開けます）。
     *
     * @param itemId - アイテムの ID
     */
    openItem: (itemId: number) => router.push({ pathname: '/items/[id]', params: { id: String(itemId) } }),
    /** 前の画面に戻ります。 */
    back: () => router.back(),
  };
}
