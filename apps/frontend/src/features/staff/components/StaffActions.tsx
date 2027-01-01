/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffStatus } from '@cloop/shared';
import Link from 'next/link';

import { BUTTON_DANGER, BUTTON_SECONDARY } from '@/shared/lib/ui-styles';

import type { StaffRow } from '../types/staff-row';

type StaffActionsProps = {
  /** アカウント */
  staff: StaffRow;
  /** 操作できない理由（できれば null） */
  lockReason: string | null;
  /** 利用状態を変えるときの処理 */
  onChangeStatus: (status: StaffStatus, message: string) => void;
  /** 削除するときの処理 */
  onDelete: () => void;
};

/**
 * アカウントの利用状態を変える操作のコンポーネントです。
 *
 * @param props - アカウント・操作できない理由・利用状態を変えるとき・削除するときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function StaffActions({ staff, lockReason, onChangeStatus, onDelete }: StaffActionsProps) {
  if (lockReason) return <span className="text-sm text-text-muted">{lockReason}</span>;
  switch (staff.status) {
    case 'active':
      return (
        <button type="button" onClick={onDelete} className={BUTTON_DANGER}>
          削除する
        </button>
      );
    case 'rejected':
      return (
        <button
          type="button"
          onClick={() => onChangeStatus('pending', '再申請できるようにしました')}
          className={BUTTON_SECONDARY}
        >
          再申請できるようにする
        </button>
      );
    default:
      return (
        <Link href="/approvals" className="text-sm font-bold text-primary hover:underline">
          利用申請の画面で承認する
        </Link>
      );
  }
}
