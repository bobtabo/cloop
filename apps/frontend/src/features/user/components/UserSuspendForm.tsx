/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { BUTTON_DANGER, INPUT, LABEL } from '@/shared/lib/ui-styles';

import { useUserSuspendForm } from '../hooks/useUserSuspendForm';

/**
 * 利用停止の理由を入れて、利用を停止するフォームのコンポーネントです。
 *
 * @param props - 停止するときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function UserSuspendForm({ onSuspend }: { onSuspend: (reason: string) => void }) {
  const form = useUserSuspendForm(onSuspend);
  return (
    <form
      className="mt-4"
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
    >
      <label className={LABEL} htmlFor="suspend-reason">
        停止の理由（操作の記録に残ります）
      </label>
      <textarea
        id="suspend-reason"
        rows={3}
        value={form.reason}
        onChange={(event) => form.setReason(event.target.value)}
        placeholder="例：同じ内容の登録をくり返し、ほかの利用者の迷惑になっているため。"
        className={INPUT}
      />
      <button type="submit" disabled={!form.ready} className={`${BUTTON_DANGER} mt-3`}>
        利用を停止する
      </button>
    </form>
  );
}
