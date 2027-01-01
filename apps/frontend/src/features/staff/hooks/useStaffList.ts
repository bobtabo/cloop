/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { StaffRole, StaffStatus } from '@cloop/shared';
import { useState } from 'react';

import { MOCK_STAFFS } from '../lib/mock-staffs';
import type { StaffFilter, StaffRow } from '../types/staff-row';

/** アカウントの一覧の状態と操作。 */
export type StaffListState = {
  /** 絞り込んだアカウント */
  staffs: StaffRow[];
  /** 利用状態の絞り込み */
  filter: StaffFilter;
  /** 操作したときの文言 */
  notice: string | null;
  /** 利用状態の絞り込みを変えます。 */
  setFilter: (filter: StaffFilter) => void;
  /** 権限・利用状態を変えられない理由を返します（変えられれば null）。 */
  lockReason: (staff: StaffRow) => string | null;
  /** 権限を変えます。 */
  changeRole: (staff: StaffRow, role: StaffRole) => void;
  /** 利用状態を変えます。 */
  changeStatus: (staff: StaffRow, status: StaffStatus, message: string) => void;
  /** 確かめてから、アカウントを削除します（退職したメンバーなど）。 */
  remove: (staff: StaffRow) => void;
};

/**
 * 管理サイトのアカウントの一覧を、仮のデータで絞り込み・操作します。
 *
 * @returns アカウントの一覧の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useStaffList(): StaffListState {
  const [rows, setRows] = useState<StaffRow[]>([...MOCK_STAFFS]);
  const [filter, setFilter] = useState<StaffFilter>('all');
  const [notice, setNotice] = useState<string | null>(null);
  const activeAdmins = rows.filter((row) => row.role === 'administrator' && row.status === 'active').length;
  const update = (id: number, patch: Partial<StaffRow>, message: string) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
    setNotice(message);
  };
  return {
    staffs: rows.filter((row) => filter === 'all' || row.status === filter),
    filter,
    notice,
    setFilter,
    lockReason: (staff) => {
      if (staff.self) return '自分の権限の変更・削除はできません。';
      if (staff.role === 'administrator' && staff.status === 'active' && activeAdmins <= 1) {
        return '最後の管理者のため、変えられません。';
      }
      return null;
    },
    changeRole: (staff, role) => update(staff.id, { role }, `${staff.name} さんの権限を変えました。`),
    changeStatus: (staff, status, message) => update(staff.id, { status }, `${staff.name} さんを${message}。`),
    remove: (staff) => {
      if (
        !window.confirm(
          `${staff.name} さんのアカウントを削除しますか？\n削除したアカウントは、管理サイトにログインできなくなります。`,
        )
      )
        return;
      setRows((current) => current.filter((row) => row.id !== staff.id));
      setNotice(`${staff.name} さんのアカウントを削除しました。`);
    },
  };
}
