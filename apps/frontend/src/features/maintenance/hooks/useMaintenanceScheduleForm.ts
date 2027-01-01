/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useState } from 'react';

import type { MaintenanceScheduleInput } from './useMaintenance';

/** 入力の初めの値。 */
const EMPTY: MaintenanceScheduleInput = { startAt: '', endAt: '', message: '' };

/** 予約のフォームの状態と操作。 */
export type MaintenanceScheduleFormState = {
  /** 入力 */
  input: MaintenanceScheduleInput;
  /** 予約できるか（すべて入れたか） */
  ready: boolean;
  /** 入力の 1 つを変えます。 */
  change: (key: keyof MaintenanceScheduleInput, value: string) => void;
  /** 入力を渡して予約し、入力を空にします。 */
  submit: () => void;
};

/**
 * メンテナンスの予約の入力を持ちます。
 *
 * @param onSchedule - 予約するときの処理
 * @returns 予約のフォームの状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useMaintenanceScheduleForm(
  onSchedule: (input: MaintenanceScheduleInput) => void,
): MaintenanceScheduleFormState {
  const [input, setInput] = useState(EMPTY);
  return {
    input,
    ready: input.startAt !== '' && input.endAt !== '' && input.message.trim() !== '',
    change: (key, value) => setInput((current) => ({ ...current, [key]: value })),
    submit: () => {
      onSchedule(input);
      setInput(EMPTY);
    },
  };
}
