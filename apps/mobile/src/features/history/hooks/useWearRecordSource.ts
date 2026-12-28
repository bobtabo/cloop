/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type ApiError, apiErrorOf, networkError } from '@cloop/api';
import { formatSlashDate } from '@cloop/shared';
import { useCallback, useEffect, useState } from 'react';

import { useApi } from '@/features/auth';
import { useMounted } from '@/shared/hooks/useMounted';

import { isRecordId, type RegionCode, toWearForm, type WearForm, type WearRecord } from '../types';

/** 編集する着用履歴の読み込みの状態（登録では loaded から始める）。 */
export type EditorState =
  { type: 'loading' } | { type: 'notFound' } | { type: 'error'; error: ApiError } | { type: 'loaded' };

/**
 * 着用情報の入力と、その元になる内容の読み込みを持ちます。
 * 編集では着用履歴を読み込んで入力とバージョンを最新にし、登録では活動地域を利用設定の活動地域から始めます。
 *
 * @param id - 編集する着用履歴の ID（登録なら undefined）
 * @param today - 今日の日付（登録の着用日の初期値）
 * @returns 読み込みの状態・入力・バージョンと操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useWearRecordSource(id: number | undefined, today: string) {
  const api = useApi();
  const isMounted = useMounted();
  const [state, setState] = useState<EditorState>(
    id === undefined ? { type: 'loaded' } : isRecordId(id) ? { type: 'loading' } : { type: 'notFound' },
  );
  const [form, setForm] = useState<WearForm>({ wornOn: formatSlashDate(today), region: null, scene: null, items: [] });
  const [version, setVersion] = useState(0);

  /** 編集する着用履歴を読み込み、入力を最新にします。 */
  const load = useCallback(async () => {
    // 形の正しくない ID は、読み込まずに見つからない状態のままにする
    if (!isRecordId(id)) return;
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
    if (!isMounted()) return;
    if (record) {
      setForm(toWearForm(record));
      setVersion(record.version);
    }
    setState(next);
  }, [api, id, isMounted]);

  /**
   * 登録では、活動地域の既定値（利用設定）を読み込みます。
   * 読み込めなくても、選べば登録できます。
   */
  const loadRegion = useCallback(async () => {
    try {
      const settings = await api.GET('/settings');
      const region = settings.data?.region;
      if (isMounted() && region)
        setForm((value) => (value.region ? value : { ...value, region: region as RegionCode }));
    } catch {
      // 読み込めなくても、活動地域を選べば登録できる
    }
  }, [api, isMounted]);

  useEffect(() => {
    // 描画を終えてから、編集では着用履歴を、登録では活動地域の既定値を読み込む
    const timer = setTimeout(() => void (id !== undefined ? load() : loadRegion()), 0);
    return () => clearTimeout(timer);
  }, [id, load, loadRegion]);

  return {
    state,
    form,
    setForm,
    version,
    load,
    /** 読み込み中にして、編集する着用履歴を読み込み直します（形の正しくない ID では何もしません）。 */
    reload: () => {
      if (!isRecordId(id)) return;
      setState({ type: 'loading' });
      void load();
    },
  };
}
