/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StatusBadge } from '@/shared/components';

import type { UserStatus } from '../types/user-row';

/**
 * 利用者の利用状態のバッジのコンポーネントです。
 *
 * @param props - 利用状態
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function UserStatusBadge({ status }: { status: UserStatus }) {
  return status === 'active' ? (
    <StatusBadge tone="green">利用中</StatusBadge>
  ) : (
    <StatusBadge tone="red">利用停止</StatusBadge>
  );
}
