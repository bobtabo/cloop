/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Button, Panel } from '@/shared/components';

import type { SuggestionFlow } from '../hooks/useSuggestion';
import type { ItemsPattern } from './RegenerationItemsDialog';

type RegenerationPanelProps = {
  flow: SuggestionFlow;
  /** アイテムを指定する再提案のダイアログを開く */
  onPick: (pattern: ItemsPattern) => void;
  /** 元の提案に戻す確認を開く */
  onRevert: () => void;
};

/**
 * 再提案（全体／アイテムを指定して変える・残す）と、元の提案に戻す操作のコンポーネントです。
 *
 * @param props - 提案の流れ・ダイアログを開く処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function RegenerationPanel({ flow, onPick, onRevert }: RegenerationPanelProps) {
  const busy = flow.working !== null;
  return (
    <Panel title="再提案" icon="refresh">
      <div className="flex flex-col gap-2 pb-3">
        <Button
          label="コーディネート全体を変える"
          icon="refresh"
          disabled={busy}
          onClick={() => flow.regenerate({ pattern: 'all' })}
        />
        <Button label="アイテムを指定して変える" icon="shirt" disabled={busy} onClick={() => onPick('change_items')} />
        <Button label="アイテムを指定して残す" icon="lock" disabled={busy} onClick={() => onPick('keep_items')} />
        {flow.changed && <Button label="元の提案に戻す" icon="back" disabled={busy} onClick={onRevert} />}
      </div>
    </Panel>
  );
}
