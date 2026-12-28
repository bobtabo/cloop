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
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useApi } from '@/features/auth';
import { useToast } from '@/shared/components';

import {
  EMPTY_EVALUATION,
  type EvaluationForm,
  isRecordId,
  toEvaluation,
  toEvaluationForm,
  type WearRecord,
} from '../types';

/** 着用履歴の読み込みの状態。 */
export type WearRecordState =
  | { type: 'loading' }
  | { type: 'notFound' }
  | { type: 'error'; error: ApiError }
  | { type: 'loaded'; record: WearRecord };

/** 開いているダイアログ。 */
export type WearRecordDialog = 'evaluation' | 'delete' | null;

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
  const [state, setState] = useState<WearRecordState>(isRecordId(id) ? { type: 'loading' } : { type: 'notFound' });
  const [dialog, setDialog] = useState<WearRecordDialog>(null);
  const [evaluation, setEvaluationState] = useState<EvaluationForm>(EMPTY_EVALUATION);
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [busy, setBusy] = useState<'evaluation' | 'delete' | null>(null);
  const [actionError, setActionError] = useState<ErrorDescription | null>(null);
  const generation = useRef({ current: 0 });
  const mounted = useRef({ current: true });

  const refresh = useCallback(async (): Promise<WearRecord | null> => {
    // 不正な ID（壊れたリンク等）は問い合わせずに、見つからないとして出す
    if (!isRecordId(id)) return null;
    const loads = ++generation.current.current;
    let next: WearRecordState;
    try {
      const response = await api.GET('/wear-records/{id}', { params: { path: { id } } });
      if (response.data) next = { type: 'loaded', record: response.data };
      else {
        const error = apiErrorOf(response);
        next = error.status === 404 ? { type: 'notFound' } : { type: 'error', error };
      }
    } catch {
      next = { type: 'error', error: networkError() };
    }
    if (loads !== generation.current.current) return null;
    setState(next);
    return next.type === 'loaded' ? next.record : null;
  }, [api, id]);

  useEffect(() => {
    const state = mounted.current;
    state.current = true;
    void refresh();
    return () => {
      state.current = false;
    };
  }, [refresh]);

  // 着用情報を編集して戻ったときに、読み込み直す（はじめは上の effect が読み込む）
  const focused = useRef(false);
  const refreshQuietly = useRef(refresh);
  useEffect(() => {
    refreshQuietly.current = refresh;
  }, [refresh]);
  useFocusEffect(
    useCallback(() => {
      if (focused.current) void refreshQuietly.current();
      focused.current = true;
    }, []),
  );

  const record = state.type === 'loaded' ? state.record : null;

  /**
   * 送った操作の失敗を出します。
   * ほかで変わっていた・なくなっていたら、最新を読み込み直します。
   */
  const fail = (error: ApiError) => {
    setFieldErrors(error.errors);
    setActionError(describeApiError(error));
    if (error.status === 404) void refresh();
    if (error.status === 409) {
      // 評価の入力も最新の内容にして、ほかで変えた評価を見てから保存し直せるようにする
      void refresh().then((latest) => {
        if (latest && mounted.current.current) setEvaluationState(toEvaluationForm(latest));
      });
    }
  };

  return {
    state,
    reload: () => {
      setState({ type: 'loading' });
      void refresh();
    },
    dialog,
    busy,
    actionError,
    /** 評価の入力 */
    evaluation,
    setEvaluation: (next: EvaluationForm) => {
      // 直した項目のエラーは消す
      setFieldErrors((errors) =>
        errors.filter((error) => {
          const field = error.field as keyof EvaluationForm;
          return !(field in next) || next[field] === evaluation[field];
        }),
      );
      setEvaluationState(next);
      setActionError(null);
    },
    fieldErrors,
    openEvaluation: () => {
      if (!record) return;
      setEvaluationState(toEvaluationForm(record));
      setFieldErrors([]);
      setActionError(null);
      setDialog('evaluation');
    },
    saveEvaluation: async () => {
      if (!record || busy) return;
      const body = toEvaluation(evaluation);
      const checked = validateSchema('WearEvaluation', body);
      setFieldErrors(checked.ok ? [] : checked.errors);
      setActionError(null);
      if (!checked.ok) return;
      setBusy('evaluation');
      try {
        const sent = await api.PUT('/wear-records/{id}/evaluation/update', {
          params: { path: { id } },
          body: { ...body, version: record.version },
        });
        if (!mounted.current.current) return;
        if (sent.error !== undefined) {
          fail(apiErrorOf(sent));
          return;
        }
        await refresh();
        setDialog(null);
        showToast('評価を保存しました');
      } catch {
        if (mounted.current.current) setActionError(describeApiError(networkError()));
      } finally {
        if (mounted.current.current) setBusy(null);
      }
    },
    openDelete: () => {
      setActionError(null);
      setDialog('delete');
    },
    remove: async () => {
      if (!record || busy) return;
      setBusy('delete');
      setActionError(null);
      try {
        const sent = await api.DELETE('/wear-records/{id}/delete', {
          params: { path: { id } },
          body: { version: record.version },
        });
        if (!mounted.current.current) return;
        if (sent.error !== undefined) {
          fail(apiErrorOf(sent));
          return;
        }
        setDialog(null);
        showToast('着用履歴を削除しました');
        router.back();
      } catch {
        if (mounted.current.current) setActionError(describeApiError(networkError()));
      } finally {
        if (mounted.current.current) setBusy(null);
      }
    },
    closeDialog: () => {
      if (!busy) setDialog(null);
    },
    openEdit: () => router.push({ pathname: '/wear/edit', params: { id: String(id) } }),
    /** クローゼットに残っているアイテムだけ、アイテム詳細を開ける */
    openItem: (itemId: number) => router.push({ pathname: '/items/[id]', params: { id: String(itemId) } }),
    back: () => router.back(),
  };
}
