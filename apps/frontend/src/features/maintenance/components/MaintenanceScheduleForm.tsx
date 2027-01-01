/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { BUTTON_PRIMARY, INPUT, LABEL, PANEL } from '@/shared/lib/ui-styles';

import type { MaintenanceScheduleInput } from '../hooks/useMaintenance';
import { useMaintenanceScheduleForm } from '../hooks/useMaintenanceScheduleForm';

/**
 * メンテナンスを予約するフォームのコンポーネントです。
 *
 * @param props - 予約するときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function MaintenanceScheduleForm({ onSchedule }: { onSchedule: (input: MaintenanceScheduleInput) => void }) {
  const form = useMaintenanceScheduleForm(onSchedule);
  const set = (key: keyof MaintenanceScheduleInput) => (event: { target: { value: string } }) =>
    form.change(key, event.target.value);
  return (
    <form
      className={`${PANEL} p-8`}
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
    >
      <h2 className="text-xl font-bold">メンテナンスを予約する</h2>
      <div className="mt-6 grid grid-cols-2 gap-4">
        <div>
          <label className={LABEL} htmlFor="maintenance-start">
            開始
          </label>
          <input
            id="maintenance-start"
            type="datetime-local"
            value={form.input.startAt}
            onChange={set('startAt')}
            className={INPUT}
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="maintenance-end">
            終了
          </label>
          <input
            id="maintenance-end"
            type="datetime-local"
            value={form.input.endAt}
            onChange={set('endAt')}
            className={INPUT}
          />
        </div>
      </div>
      <div className="mt-4">
        <label className={LABEL} htmlFor="maintenance-message">
          スマホアプリに出す文言
        </label>
        <textarea
          id="maintenance-message"
          rows={2}
          value={form.input.message}
          onChange={set('message')}
          className={INPUT}
        />
      </div>
      <p className="mt-3 text-base text-text-muted">前もって知らせるときは、お知らせを別に作ります。</p>
      <button type="submit" disabled={!form.ready} className={`${BUTTON_PRIMARY} mt-4`}>
        予約する
      </button>
    </form>
  );
}
