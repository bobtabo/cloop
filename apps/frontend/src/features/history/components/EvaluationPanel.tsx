/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Feeling } from '@cloop/shared';

import { Button, Panel } from '@/shared/components';

import { isEvaluated, type WearRecord } from '../types';
import { DetailRow } from './DetailRow';

/**
 * 評価のパネルのコンポーネントです。
 * 評価していなければ、評価を促します。
 *
 * @param props - 着用履歴・処理中か・評価を編集する処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function EvaluationPanel({ record, busy, onEdit }: { record: WearRecord; busy: boolean; onEdit: () => void }) {
  return (
    <Panel title="評価" icon="star">
      <div className="flex flex-col gap-2 pb-3">
        {isEvaluated(record) ? (
          <>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
              <DetailRow label="体感評価" value={record.feeling ? Feeling.label(record.feeling) : '未登録'} />
              <DetailRow
                label="満足度"
                value={record.satisfaction ? `星 ${record.satisfaction}（5 段階）` : '未登録'}
              />
              <DetailRow label="メモ" value={record.memo ? record.memo : '未登録'} />
            </dl>
            <Button label="評価を編集" icon="edit" disabled={busy} onClick={onEdit} />
          </>
        ) : (
          <>
            <p className="text-sm text-text-muted">まだ評価していません。着た感想を残すと、次の提案に活かされます。</p>
            <Button label="評価する" icon="star" variant="primary" disabled={busy} onClick={onEdit} />
          </>
        )}
      </div>
    </Panel>
  );
}
