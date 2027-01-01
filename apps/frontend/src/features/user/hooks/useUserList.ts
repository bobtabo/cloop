/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useMemo, useState } from 'react';

import { MOCK_USERS } from '../lib/mock-users';
import type { UserFilter, UserRow } from '../types/user-row';

/** 利用者の一覧の状態と操作。 */
export type UserListState = {
  /** 絞り込んだ利用者 */
  users: UserRow[];
  /** 利用状態ごとの件数 */
  counts: Record<UserFilter, number>;
  /** キーワード */
  keyword: string;
  /** 利用状態の絞り込み */
  filter: UserFilter;
  /** 詳細を開いている利用者（開いていなければ null） */
  selected: UserRow | null;
  /** 操作したときの文言 */
  notice: string | null;
  /** キーワードを変えます。 */
  setKeyword: (keyword: string) => void;
  /** 利用状態の絞り込みを変えます。 */
  setFilter: (filter: UserFilter) => void;
  /** 利用者の詳細を開きます。 */
  select: (id: number | null) => void;
  /** 利用を停止します。 */
  suspend: (reason: string) => void;
  /** 利用の停止を解除します。 */
  resume: () => void;
};

/**
 * 利用者の一覧を、仮のデータで絞り込み・操作します（モック）。
 *
 * @returns 利用者の一覧の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useUserList(): UserListState {
  const [rows, setRows] = useState<UserRow[]>([...MOCK_USERS]);
  const [keyword, setKeyword] = useState('');
  const [filter, setFilter] = useState<UserFilter>('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const users = useMemo(() => {
    const word = keyword.trim();
    return rows.filter(
      (row) =>
        (filter === 'all' || row.status === filter) &&
        (word === '' || row.nickname.includes(word) || String(row.id) === word),
    );
  }, [rows, keyword, filter]);
  const counts = {
    all: rows.length,
    active: rows.filter((row) => row.status === 'active').length,
    suspended: rows.filter((row) => row.status === 'suspended').length,
  };
  const update = (patch: Partial<UserRow>, message: string) => {
    setRows((current) => current.map((row) => (row.id === selectedId ? { ...row, ...patch } : row)));
    setNotice(message);
  };
  return {
    users,
    counts,
    keyword,
    filter,
    selected: rows.find((row) => row.id === selectedId) ?? null,
    notice,
    setKeyword,
    setFilter,
    select: (id) => {
      setSelectedId(id);
      setNotice(null);
    },
    suspend: (reason) =>
      update(
        { status: 'suspended', suspension: { reason, at: '2027/01/01 10:00', by: 'あなた' } },
        '利用を停止しました（モック）。',
      ),
    resume: () => update({ status: 'active', suspension: null }, '利用の停止を解除しました（モック）。'),
  };
}
