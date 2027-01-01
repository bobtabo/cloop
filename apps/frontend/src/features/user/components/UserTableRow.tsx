/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider, Region } from '@cloop/shared';
import { ChevronRight } from 'lucide-react';

import { TD, TR } from '@/shared/lib/ui-styles';

import type { UserRow } from '../types/user-row';
import { UserStatusBadge } from './UserStatusBadge';

type UserTableRowProps = {
  /** 利用者 */
  user: UserRow;
  /** 詳細を開くときの処理 */
  onOpen: () => void;
};

/**
 * 利用者の一覧の 1 行のコンポーネントです。
 *
 * @param props - 利用者・詳細を開くときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function UserTableRow({ user, onOpen }: UserTableRowProps) {
  return (
    <tr className={`${TR} cursor-pointer hover:bg-primary-soft/30`} onClick={onOpen}>
      <td className={`${TD} text-text-muted`}>{user.id}</td>
      <td className={TD}>
        <button type="button" onClick={onOpen} className="font-bold hover:underline">
          {user.nickname}
        </button>
      </td>
      <td className={`${TD} whitespace-nowrap`}>{Provider.label(user.provider)}</td>
      <td className={`${TD} whitespace-nowrap`}>{Region.label(user.region)}</td>
      <td className={`${TD} whitespace-nowrap`}>{user.registeredAt}</td>
      <td className={`${TD} whitespace-nowrap`}>{user.lastActiveAt}</td>
      <td className={TD}>
        <UserStatusBadge status={user.status} />
      </td>
      <td className={`${TD} text-text-muted`}>
        <ChevronRight className="size-5" aria-hidden />
      </td>
    </tr>
  );
}
