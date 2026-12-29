/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { ManagementRole } from '@cloop/shared';

/** 権限の強さ（大きいほど強い）。 */
const ROLE_LEVEL: Record<ManagementRole, number> = { guest: 0, operator: 1, administrator: 2 };

/**
 * アカウントが、指定した権限以上の操作をできるかを返します。
 * guest より上の権限が要る操作は、利用中のアカウントだけができます（バックエンドでも確かめる）。
 *
 * @param account - ログイン中のアカウント
 * @param role - 操作に要る権限
 * @returns できれば true
 * @author satoshi.nagashiba@gmail.com
 */
export function hasRole(account: components['schemas']['ManagementAccountMe'], role: ManagementRole): boolean {
  if (role !== 'guest' && account.status !== 'active') return false;
  return ROLE_LEVEL[account.role] >= ROLE_LEVEL[role];
}
