/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { MockNotice, PageHeader } from '@/shared/components';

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
      <MockNotice />
      {state.notice && (
        <p role="status" className="mt-6 text-base">
          {state.notice}
        </p>
      )}
      <div className="mt-8 grid grid-cols-2 items-start gap-8">
        <MaintenanceStatusCard running={state.running} onStart={state.startNow} onStop={state.stop} />
        <MaintenanceScheduleForm onSchedule={state.schedule} />
      </div>
      <h2 className="mt-12 text-xl font-bold">予約と履歴</h2>
      <div className="mt-4">
        <MaintenanceTable windows={state.windows} onCancel={state.cancel} />
      </div>
    </>
  );
}
