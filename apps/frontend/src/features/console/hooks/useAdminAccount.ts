/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { components } from '@cloop/api';
import { useContext } from 'react';

import { AdminAccountContext } from '../lib/admin-account-context';

/**
 * ログイン中のアカウントを返します（管理サイトの枠の中の画面で使う）。
 *
 * @returns ログイン中のアカウント
 * @throws Error 管理サイトの枠の外で使ったとき
 * @author satoshi.nagashiba@gmail.com
 */
export function useAdminAccount(): components['schemas']['ManagementAccountMe'] {
  const account = useContext(AdminAccountContext);
  if (account === null) throw new Error('useAdminAccount は ConsoleLayout の中で使ってください');
  return account;
}
