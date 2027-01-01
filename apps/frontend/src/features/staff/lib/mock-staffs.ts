/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { StaffRow } from '../types/staff-row';

/** 一覧に出す、仮のアカウント。 */
export const MOCK_STAFFS: readonly StaffRow[] = [
  {
    id: 1,
    name: '管理 太郎',
    email: 'taro@example.com',
    role: 'administrator',
    status: 'active',
    lastLoginAt: '2027/01/01 09:12',
    self: true,
  },
  {
    id: 2,
    name: '運用 花子',
    email: 'hanako@example.com',
    role: 'operator',
    status: 'active',
    lastLoginAt: '2026/12/31 18:40',
    self: false,
  },
  {
    id: 5,
    name: '保守 次郎',
    email: 'jiro@example.com',
    role: 'operator',
    status: 'suspended',
    lastLoginAt: '2026/11/20 10:05',
    self: false,
  },
  {
    id: 7,
    name: '外部 三郎',
    email: 'saburo@example.net',
    role: 'guest',
    status: 'rejected',
    lastLoginAt: '2026/12/18 13:22',
    self: false,
  },
  {
    id: 8,
    name: '新人 四葉',
    email: 'yotsuba@example.com',
    role: 'guest',
    status: 'pending',
    lastLoginAt: '2026/12/31 20:01',
    self: false,
  },
];
