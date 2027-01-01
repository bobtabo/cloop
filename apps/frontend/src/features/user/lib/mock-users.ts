/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { UserOperationLog, UserRow } from '../types/user-row';

/** 一覧に出す、仮の利用者。 */
export const MOCK_USERS: readonly UserRow[] = [
  {
    id: 1024,
    nickname: 'はるか',
    provider: 'google',
    region: 'tokyo',
    status: 'active',
    registeredAt: '2026/12/30 21:14',
    lastActiveAt: '2027/01/01 08:02',
    suspension: null,
  },
  {
    id: 1023,
    nickname: 'たくみ',
    provider: 'line',
    region: 'osaka',
    status: 'active',
    registeredAt: '2026/12/29 12:40',
    lastActiveAt: '2026/12/31 23:55',
    suspension: null,
  },
  {
    id: 1022,
    nickname: 'みお',
    provider: 'amazon',
    region: 'fukuoka',
    status: 'active',
    registeredAt: '2026/12/28 09:03',
    lastActiveAt: '2026/12/31 07:30',
    suspension: null,
  },
  {
    id: 1019,
    nickname: 'spam_user_19',
    provider: 'google',
    region: 'tokyo',
    status: 'suspended',
    registeredAt: '2026/12/20 03:12',
    lastActiveAt: '2026/12/24 02:48',
    suspension: {
      reason: '同じ内容の登録をくり返し、ほかの利用者の迷惑になっているため。',
      at: '2026/12/24 10:15',
      by: '管理 太郎',
    },
  },
  {
    id: 1015,
    nickname: 'そうた',
    provider: 'line',
    region: 'hokkaido',
    status: 'active',
    registeredAt: '2026/12/15 18:22',
    lastActiveAt: '2026/12/30 19:41',
    suspension: null,
  },
  {
    id: 1011,
    nickname: 'ゆい',
    provider: 'google',
    region: 'aichi',
    status: 'active',
    registeredAt: '2026/12/10 11:05',
    lastActiveAt: '2026/12/29 12:10',
    suspension: null,
  },
  {
    id: 1008,
    nickname: 'けんと',
    provider: 'amazon',
    region: 'miyagi',
    status: 'active',
    registeredAt: '2026/12/05 20:47',
    lastActiveAt: '2026/12/27 08:33',
    suspension: null,
  },
  {
    id: 1003,
    nickname: 'りん',
    provider: 'google',
    region: 'okinawa',
    status: 'active',
    registeredAt: '2026/12/01 07:58',
    lastActiveAt: '2026/12/26 21:05',
    suspension: null,
  },
];

/** 利用者への、仮の操作の記録（利用者 ID ごと）。 */
export const MOCK_USER_LOGS: Readonly<Record<number, readonly UserOperationLog[]>> = {
  1019: [
    {
      at: '2026/12/24 10:15',
      staff: '管理 太郎',
      action: '利用停止',
      detail: '同じ内容の登録をくり返し、ほかの利用者の迷惑になっているため。',
    },
    {
      at: '2026/12/22 16:40',
      staff: '運用 花子',
      action: 'メモ',
      detail: '問い合わせ窓口に、迷惑の報告が 3 件あった。',
    },
  ],
};
