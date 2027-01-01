/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StatusBadge } from '@/shared/components';
import type { BadgeTone } from '@/shared/components';
import { BUTTON_SECONDARY, TABLE, TABLE_HEAD, TD, TH, TR } from '@/shared/lib/ui-styles';

import type { MaintenanceStatus } from '@cloop/shared';

import type { MaintenanceWindow } from '../types/maintenance-window';

/** 状態ごとの名前と色。 */
const STATUS: Record<MaintenanceStatus, { label: string; tone: BadgeTone }> = {
  scheduled: { label: '予約', tone: 'blue' },
  running: { label: 'メンテナンス中', tone: 'amber' },
  finished: { label: '終了', tone: 'gray' },
  cancelled: { label: '取り消し', tone: 'gray' },
};

/** 表の見出し。 */
const COLUMNS = ['状態', '期間', '開始のしかた', 'スマホアプリに出す文言', '登録'];

type MaintenanceTableProps = {
  /** メンテナンス（新しい順） */
  windows: readonly MaintenanceWindow[];
  /** 予約を取り消すときの処理 */
  onCancel: (id: number) => void;
};

/**
 * メンテナンスの予約と履歴の表のコンポーネントです。
 *
 * @param props - メンテナンス・取り消しの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function MaintenanceTable({ windows, onCancel }: MaintenanceTableProps) {
  return (
    <table className={TABLE}>
      <thead className={TABLE_HEAD}>
        <tr>
          {COLUMNS.map((column) => (
            <th key={column} className={TH}>
              {column}
            </th>
          ))}
          <th className={TH}>
            <span className="sr-only">操作</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {windows.map((w) => (
          <tr key={w.id} className={TR}>
            <td className={TD}>
              <StatusBadge tone={STATUS[w.status].tone}>{STATUS[w.status].label}</StatusBadge>
            </td>
            <td className={`${TD} text-sm whitespace-nowrap`}>
              {w.startAt}
              <br />〜 {w.endAt ?? '解除するまで'}
            </td>
            <td className={`${TD} text-sm whitespace-nowrap`}>{w.scheduled ? '予約' : 'すぐに開始'}</td>
            <td className={`${TD} text-sm`}>{w.message}</td>
            <td className={`${TD} text-sm whitespace-nowrap text-text-muted`}>{w.createdBy}</td>
            <td className={TD}>
              {w.status === 'scheduled' && (
                <button type="button" onClick={() => onCancel(w.id)} className={BUTTON_SECONDARY}>
                  取り消す
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
