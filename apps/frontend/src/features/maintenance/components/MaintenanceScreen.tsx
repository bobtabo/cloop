/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { CalendarClock, ChevronDown } from 'lucide-react';

import { PageHeader } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { useMaintenance } from '../hooks/useMaintenance';
import { MaintenanceScheduleForm } from './MaintenanceScheduleForm';
import { MaintenanceStatusCard } from './MaintenanceStatusCard';
import { MaintenanceTable } from './MaintenanceTable';

/**
 * メンテナンス管理の画面のコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function MaintenanceScreen() {
  const state = useMaintenance();
  return (
    <>
      <PageHeader
        title="メンテナンス管理"
        description="スマホアプリを止めて、メンテナンス中であることを出します。すぐに開始するか、日時を決めて予約します。"
      />
      {state.notice && (
        <p role="status" className="mt-6 text-base">
          {state.notice}
        </p>
      )}
      <div className="mt-8 flex flex-col gap-6">
        <MaintenanceStatusCard running={state.running} onStart={state.startNow} onStop={state.stop} />
        <div>
          <button
            type="button"
            aria-expanded={state.scheduleOpen}
            onClick={state.toggleSchedule}
            className="flex items-center gap-2 text-base font-bold text-primary hover:underline"
          >
            <CalendarClock className="size-5" aria-hidden />
            日時を決めて予約する
            <ChevronDown
              className={cx('size-4 transition-transform', state.scheduleOpen && 'rotate-180')}
              aria-hidden
            />
          </button>
          {state.scheduleOpen && (
            <div className="mt-4">
              <MaintenanceScheduleForm onSchedule={state.schedule} />
            </div>
          )}
        </div>
      </div>
      <h2 className="mt-12 text-xl font-bold">予約と履歴</h2>
      <div className="mt-4">
        <MaintenanceTable windows={state.windows} onCancel={state.cancel} />
      </div>
    </>
  );
}
