/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useState } from 'react';

/** 利用停止のフォームの状態と操作。 */
export type UserSuspendFormState = {
  /** 入力した理由 */
  reason: string;
  /** 停止できるか（理由を入れたか） */
  ready: boolean;
  /** 理由を変えます。 */
  setReason: (reason: string) => void;
  /** 理由を渡して停止し、入力を空にします。 */
  submit: () => void;
};

/**
 * 利用停止の理由の入力を持ちます。
 *
 * @param onSuspend - 停止するときの処理
 * @returns 利用停止のフォームの状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useUserSuspendForm(onSuspend: (reason: string) => void): UserSuspendFormState {
  const [reason, setReason] = useState('');
  return {
    reason,
    ready: reason.trim() !== '',
    setReason,
    submit: () => {
      onSuspend(reason.trim());
      setReason('');
    },
  };
}
