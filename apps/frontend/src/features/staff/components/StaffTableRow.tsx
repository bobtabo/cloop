/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StaffRole, StaffStatus } from '@cloop/shared';

import { StatusBadge } from '@/shared/components';
import { TD, TR } from '@/shared/lib/ui-styles';

import { STAFF_STATUS_TONE } from '../lib/staff-status';
import type { StaffRow } from '../types/staff-row';
import { StaffActions } from './StaffActions';

type StaffTableRowProps = {
  /** アカウント */
  staff: StaffRow;
  /** 操作できない理由（できれば null） */
  lockReason: string | null;
  /** 権限を変えるときの処理 */
  onChangeRole: (role: StaffRow['role']) => void;
  /** 利用状態を変えるときの処理 */
  onChangeStatus: (status: StaffRow['status'], message: string) => void;
  /** 削除するときの処理 */
  onDelete: () => void;
};

/**
 * アカウントの一覧の 1 行のコンポーネントです。
 *
 * @param props - アカウント・操作できない理由・権限・利用状態を変えるとき・削除するときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function StaffTableRow({ staff, lockReason, onChangeRole, onChangeStatus, onDelete }: StaffTableRowProps) {
  // 権限を変えられるのは、利用中のアカウントだけ
  const roleEditable = staff.status === 'active' && lockReason === null;
  return (
    <tr className={TR}>
      <td className={TD}>
        <p className="font-bold">
          {staff.name}
          {staff.self && <span className="ml-2 text-xs font-medium text-text-muted">（あなた）</span>}
        </p>
        <p className="text-sm text-text-muted">{staff.email}</p>
      </td>
      <td className={TD}>
        {roleEditable ? (
          <select
            aria-label={`${staff.name} さんの権限`}
            value={staff.role}
            onChange={(event) => onChangeRole(event.target.value as typeof staff.role)}
            className="rounded-lg border border-border-control bg-surface px-3 py-1.5 text-base"
          >
            <option value="operator">{StaffRole.label('operator')}</option>
            <option value="administrator">{StaffRole.label('administrator')}</option>
          </select>
        ) : (
          StaffRole.label(staff.role)
        )}
      </td>
      <td className={TD}>
        <StatusBadge tone={STAFF_STATUS_TONE[staff.status]}>{StaffStatus.label(staff.status)}</StatusBadge>
      </td>
      <td className={`${TD} text-sm whitespace-nowrap`}>{staff.lastLoginAt}</td>
      <td className={TD}>
        <div className="flex justify-end">
          <StaffActions staff={staff} lockReason={lockReason} onChangeStatus={onChangeStatus} onDelete={onDelete} />
        </div>
      </td>
    </tr>
  );
}
