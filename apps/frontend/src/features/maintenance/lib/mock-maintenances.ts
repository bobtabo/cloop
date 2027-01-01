/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { MaintenanceWindow } from '../types/maintenance-window';

/** 仮のメンテナンス（新しい順）。 */
export const MOCK_MAINTENANCES: readonly MaintenanceWindow[] = [
  {
    id: 4,
    scheduled: true,
    startAt: '2027/01/10 02:00',
    endAt: '2027/01/10 04:00',
    message: 'サーバーの更新のため、2:00〜4:00 はご利用いただけません。',
    status: 'scheduled',
    createdBy: '管理 太郎',
  },
  {
    id: 3,
    scheduled: false,
    startAt: '2026/12/03 17:05',
    endAt: '2026/12/03 18:20',
    message: '不具合の調査のため、一時的にご利用いただけません。',
    status: 'finished',
    createdBy: '管理 太郎',
  },
  {
    id: 2,
    scheduled: true,
    startAt: '2026/11/15 02:00',
    endAt: '2026/11/15 03:00',
    message: 'サーバーの更新のため、2:00〜3:00 はご利用いただけません。',
    status: 'cancelled',
    createdBy: '管理 太郎',
  },
  {
    id: 1,
    scheduled: true,
    startAt: '2026/10/25 02:00',
    endAt: '2026/10/25 03:30',
    message: 'サーバーの更新のため、2:00〜3:30 はご利用いただけません。',
    status: 'finished',
    createdBy: '管理 太郎',
  },
];

/** すぐに開始するときの、スマホアプリに出す文言の例。 */
export const DEFAULT_MESSAGE = 'ただいまメンテナンス中です。しばらくしてから、もう一度お試しください。';
