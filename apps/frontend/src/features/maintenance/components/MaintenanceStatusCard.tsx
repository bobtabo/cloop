/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { CircleCheck, TriangleAlert } from 'lucide-react';
import { useState } from 'react';

import { cx } from '@/shared/lib/cx';
import { BUTTON_DANGER, BUTTON_PRIMARY, INPUT, LABEL, PANEL } from '@/shared/lib/ui-styles';

import { DEFAULT_MESSAGE } from '../lib/mock-maintenances';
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
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const Icon = running ? TriangleAlert : CircleCheck;
  return (
    <section className={cx(PANEL, 'p-8', running && 'border-amber-300 bg-amber-50/60')}>
      <div className="flex items-center gap-4">
        <Icon className={cx('size-10', running ? 'text-amber-600' : 'text-emerald-600')} aria-hidden />
        <div>
          <p className="text-base text-text-muted">いまの状態</p>
          <p className="text-[30px] leading-tight font-bold">{running ? 'メンテナンス中' : '通常どおり利用できます'}</p>
        </div>
      </div>
      {running ? (
        <div className="mt-6">
          <p className="text-lg">{running.message}</p>
          <p className="mt-2 text-base text-text-muted">
            {running.startAt} から・{running.createdBy}（管理サイトは、メンテナンス中も使えます）
          </p>
          <button type="button" onClick={onStop} className={`${BUTTON_PRIMARY} mt-6`}>
            メンテナンスを解除する
          </button>
        </div>
      ) : (
        <div className="mt-6">
          <label className={LABEL} htmlFor="maintenance-now-message">
            スマホアプリに出す文言
          </label>
          <input
            id="maintenance-now-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            className={INPUT}
          />
          <button type="button" onClick={() => onStart(message)} className={`${BUTTON_DANGER} mt-4`}>
            すぐにメンテナンスを開始する
          </button>
        </div>
      )}
    </section>
  );
}
