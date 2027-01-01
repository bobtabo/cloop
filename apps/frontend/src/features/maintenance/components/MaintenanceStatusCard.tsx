/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { CircleCheck, TriangleAlert } from 'lucide-react';

import { cx } from '@/shared/lib/cx';
import { BUTTON_DANGER, BUTTON_PRIMARY, INPUT, LABEL, PANEL } from '@/shared/lib/ui-styles';

import { useMaintenanceMessage } from '../hooks/useMaintenanceMessage';
import type { MaintenanceWindow } from '../types/maintenance-window';

type MaintenanceStatusCardProps = {
  /** メンテナンス中のもの（無ければ null） */
  running: MaintenanceWindow | null;
  /** すぐに開始するときの処理 */
  onStart: (message: string) => void;
  /** 解除するときの処理 */
  onStop: () => void;
};

/**
 * いまのメンテナンスの状態と、すぐの開始・解除のコンポーネントです。
 *
 * @param props - メンテナンス中のもの・開始・解除の処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function MaintenanceStatusCard({ running, onStart, onStop }: MaintenanceStatusCardProps) {
  const { message, setMessage } = useMaintenanceMessage();
  const Icon = running ? TriangleAlert : CircleCheck;
  return (
    <section className={cx(PANEL, 'flex items-center gap-10 px-8 py-6', running && 'border-amber-300 bg-amber-50/60')}>
      <div className="flex w-[300px] shrink-0 items-center gap-4">
        <Icon className={cx('size-10', running ? 'text-amber-600' : 'text-emerald-600')} aria-hidden />
        <div>
          <p className="text-sm text-text-muted">いまの状態</p>
          <p className="text-xl leading-tight font-bold">{running ? 'メンテナンス中' : '通常どおり利用できます'}</p>
        </div>
      </div>
      {running ? (
        <div className="flex min-w-0 flex-1 items-center justify-between gap-6">
          <div className="min-w-0">
            <p className="text-base">{running.message}</p>
            <p className="mt-1 text-sm text-text-muted">
              {running.startAt} から・{running.createdBy}（管理サイトは、メンテナンス中も使えます）
            </p>
          </div>
          <button type="button" onClick={onStop} className={BUTTON_PRIMARY}>
            メンテナンスを解除する
          </button>
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 items-end gap-4">
          <div className="min-w-0 flex-1">
            <label className={LABEL} htmlFor="maintenance-now-message">
              スマホアプリに出す文言
            </label>
            <input
              id="maintenance-now-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className={INPUT}
            />
          </div>
          <button type="button" onClick={() => onStart(message)} className={BUTTON_DANGER}>
            すぐにメンテナンスを開始する
          </button>
        </div>
      )}
    </section>
  );
}
