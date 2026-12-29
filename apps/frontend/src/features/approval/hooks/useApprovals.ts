/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, type components, describeApiError, networkError } from '@cloop/api';
import { ApprovalResult } from '@cloop/shared';
import { useCallback, useEffect, useState } from 'react';

import { api } from '@/shared/api';

/** 1 ページの件数。 */
const PAGE_SIZE = 20;

/** 利用申請の一覧の状態と操作。 */
export type ApprovalsState = {
  /** 利用申請中のアカウント（読み込む前は null） */
  accounts: components['schemas']['ManagementAccount'][] | null;
  pager: components['schemas']['Pager'] | null;
  /** 読み込み・承認に失敗したときの文言 */
  error: string | null;
  /** 承認・拒否したときの文言 */
  notice: string | null;
  /** 承認・拒否している途中のアカウントの ID */
  busyId: number | null;
  /** ページを移ります。 */
  goTo: (page: number) => void;
  /** 利用申請を承認・拒否します。 */
  decide: (account: components['schemas']['ManagementAccount'], result: ApprovalResult) => Promise<void>;
};

/**
 * 利用申請中のアカウントを読み込み、承認・拒否します（Administrator だけ）。
 *
 * @returns 利用申請の一覧の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useApprovals(): ApprovalsState {
  const [page, setPage] = useState(1);
  // 承認・拒否したあとに読み込み直すための番号
  const [version, setVersion] = useState(0);
  const [accounts, setAccounts] = useState<components['schemas']['ManagementAccount'][] | null>(null);
  const [pager, setPager] = useState<components['schemas']['Pager'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    api.GET('/admin/accounts', { params: { query: { status: 'pending', page, limit: PAGE_SIZE } } }).then(
      (response) => {
        if (!active) return;
        if (response.data) {
          setAccounts(response.data.data);
          setPager(response.data.pager);
          // 最後のページの申請をすべて決めたら、前のページに戻る
          if (response.data.data.length === 0 && page > 1) setPage(page - 1);
        } else {
          setError(describeApiError(apiErrorOf(response)).message);
        }
      },
      () => {
        if (active) setError(describeApiError(networkError()).message);
      },
    );
    return () => {
      active = false;
    };
  }, [page, version]);

  const decide = useCallback(async (account: components['schemas']['ManagementAccount'], result: ApprovalResult) => {
    setBusyId(account.id);
    setError(null);
    setNotice(null);
    try {
      const response = await api.POST('/admin/accounts/{id}/approvals/store', {
        params: { path: { id: account.id } },
        body: { result },
      });
      if (response.data) {
        setNotice(`${account.name ?? account.email} さんの利用申請を${ApprovalResult.label(result)}しました。`);
      } else {
        setError(describeApiError(apiErrorOf(response)).message);
      }
    } catch {
      setError(describeApiError(networkError()).message);
    } finally {
      setBusyId(null);
      setVersion((current) => current + 1);
    }
  }, []);

  return { accounts, pager, error, notice, busyId, goTo: setPage, decide };
}
