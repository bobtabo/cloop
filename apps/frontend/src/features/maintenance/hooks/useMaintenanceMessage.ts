/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useState } from 'react';

import { DEFAULT_MESSAGE } from '../lib/mock-maintenances';

/** すぐに開始するときの文言の状態と操作。 */
export type MaintenanceMessageState = {
  /** スマホアプリに出す文言 */
  message: string;
  /** 文言を変えます。 */
  setMessage: (message: string) => void;
};

/**
 * すぐにメンテナンスを開始するときの、スマホアプリに出す文言の入力を持ちます。
 *
 * @returns 文言の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useMaintenanceMessage(): MaintenanceMessageState {
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  return { message, setMessage };
}
