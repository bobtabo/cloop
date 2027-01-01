/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { formatSlashDate } from '@cloop/shared';
import { useState } from 'react';

import { MOCK_MAINTENANCES } from '../lib/mock-maintenances';
import type { MaintenanceWindow } from '../types/maintenance-window';

/**
 * 日時の入力欄の値（YYYY-MM-DDTHH:mm）を、表示の形（YYYY/MM/DD HH:mm）にします。
 *
 * @param value - 日時の入力欄の値
 * @returns 表示の形の日時
 */
function formatDateTime(value: string): string {
  const [date = '', time = ''] = value.split('T');
  return `${formatSlashDate(date)} ${time}`;
}

/** 予約の入力。 */
export type MaintenanceScheduleInput = {
  /** 開始日時 */
  startAt: string;
  /** 終了日時 */
  endAt: string;
  /** スマホアプリに出す文言 */
  message: string;
};

/** メンテナンス管理の状態と操作。 */
export type MaintenanceState = {
  /** メンテナンス中のもの（無ければ null） */
  running: MaintenanceWindow | null;
  /** すべてのメンテナンス（新しい順） */
  windows: MaintenanceWindow[];
  /** 操作したときの文言 */
  notice: string | null;
  /** 予約のフォームを開いているか（予約はたまにしか使わないため、普段は閉じておく） */
  scheduleOpen: boolean;
  /** 予約のフォームを開く・閉じます。 */
  toggleSchedule: () => void;
  /** すぐに開始します。 */
  startNow: (message: string) => void;
  /** メンテナンスを解除します。 */
  stop: () => void;
  /** 予約します。 */
  schedule: (input: MaintenanceScheduleInput) => void;
  /** 予約を取り消します。 */
  cancel: (id: number) => void;
};

/**
 * メンテナンスの開始・解除・予約を、仮のデータで行います。
 *
 * @returns メンテナンス管理の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useMaintenance(): MaintenanceState {
  const [windows, setWindows] = useState<MaintenanceWindow[]>([...MOCK_MAINTENANCES]);
  const [notice, setNotice] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const add = (window: Omit<MaintenanceWindow, 'id' | 'createdBy'>, message: string) => {
    setWindows((current) => [{ ...window, id: current.length + 1, createdBy: 'あなた' }, ...current]);
    setNotice(message);
  };
  const patch = (match: (w: MaintenanceWindow) => boolean, changes: Partial<MaintenanceWindow>, message: string) => {
    setWindows((current) => current.map((w) => (match(w) ? { ...w, ...changes } : w)));
    setNotice(message);
  };
  return {
    running: windows.find((w) => w.status === 'running') ?? null,
    windows,
    notice,
    scheduleOpen,
    toggleSchedule: () => setScheduleOpen((open) => !open),
    startNow: (message) =>
      add(
        { scheduled: false, startAt: '2027/01/01 10:00', endAt: null, message, status: 'running' },
        'メンテナンスを開始しました。',
      ),
    stop: () =>
      patch(
        (w) => w.status === 'running',
        { status: 'finished', endAt: '2027/01/01 10:30' },
        'メンテナンスを解除しました。',
      ),
    schedule: ({ startAt, endAt, message }) => {
      setScheduleOpen(false);
      add(
        {
          scheduled: true,
          startAt: formatDateTime(startAt),
          endAt: formatDateTime(endAt),
          message,
          status: 'scheduled',
        },
        'メンテナンスを予約しました。',
      );
    },
    cancel: (id) => patch((w) => w.id === id, { status: 'cancelled' }, '予約を取り消しました。'),
  };
}
