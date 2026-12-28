/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { formatJapaneseDate, Region, Scene } from '@cloop/shared';
import { useState } from 'react';

import { Button, ConfirmDialog, EmptyState, LoadingOverlay, Panel } from '@/shared/components';

import type { SuggestionFlow } from '../hooks/useSuggestion';
import { CandidatePanel } from './CandidatePanel';
import { type ItemsPattern, RegenerationItemsDialog } from './RegenerationItemsDialog';
import { RegenerationPanel } from './RegenerationPanel';
import { SuggestedOutfit } from './SuggestedOutfit';

/**
 * 提案結果のコンポーネントです。
 * 全身コーディネートの案・提案理由・カテゴリー別候補を出し、
 * 再提案（全体／アイテムを指定して変える・残す／カテゴリー）・手動の差し替え・元の提案に戻す・着用履歴の登録へ進めます（#2・#41）。
 *
 * @param props - 提案の流れ
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ResultStep({ flow }: { flow: SuggestionFlow }) {
  const [picker, setPicker] = useState<ItemsPattern | null>(null);
  const [targets, setTargets] = useState<number[]>([]);
  const [confirmRevert, setConfirmRevert] = useState(false);
  const { set, outfit } = flow;
  if (!set) return null;
  const busy = flow.working !== null;
  const condition = set.condition;

  if (!outfit) {
    return (
      <EmptyState
        icon="closet"
        title="条件に合うコーディネートが見つかりませんでした"
        description="避けたいアイテムを減らすか、クローゼットにアイテムを登録してから、もう一度お試しください。"
        action={<Button label="条件を変更する" variant="primary" onClick={() => flow.goTo('condition')} />}
      />
    );
  }

  /**
   * し直しの対象のアイテムを選ぶダイアログを開きます。
   *
   * @param pattern - し直しの種類
   */
  const openPicker = (pattern: ItemsPattern) => {
    setTargets([]);
    setPicker(pattern);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-text-muted">
        {formatJapaneseDate(condition.target_date, { weekday: true })}・
        {Region.label(condition.region ?? set.weather.region)}
        {condition.scene ? `・${Scene.label(condition.scene)}` : ''}
      </p>
      <SuggestedOutfit flow={flow} />
      <Panel title="提案理由" icon="bot">
        <p aria-live="polite" className="pb-3 text-md whitespace-pre-wrap">
          {outfit.reason}
        </p>
      </Panel>
      {flow.resultError && (
        <p role="alert" className="text-sm font-bold text-danger">
          {flow.resultError.message}
        </p>
      )}
      <CandidatePanel flow={flow} />
      <RegenerationPanel flow={flow} onPick={openPicker} onRevert={() => setConfirmRevert(true)} />
      <div className="flex flex-col gap-1.5">
        <Button
          label="この服装を着用履歴に登録"
          icon="calendar"
          variant="primary"
          size="lg"
          disabled={busy || !flow.canRecord}
          onClick={flow.startRecord}
        />
        {!flow.canRecord && flow.items.length > 0 && (
          <p className="text-center text-sm text-text-muted">明日の服装は、明日になってから着用履歴に登録できます。</p>
        )}
        <Button label="条件を変更する" disabled={busy} onClick={() => flow.goTo('condition')} />
      </div>
      <RegenerationItemsDialog
        pattern={picker}
        items={outfit.items}
        targets={targets}
        onToggle={(id) =>
          setTargets((list) => (list.includes(id) ? list.filter((value) => value !== id) : [...list, id]))
        }
        onClose={() => setPicker(null)}
        onSubmit={() => {
          if (!picker) return;
          flow.regenerate({ pattern: picker, outfit_index: flow.outfitIndex, item_ids: targets });
          setPicker(null);
        }}
      />
      <ConfirmDialog
        open={confirmRevert}
        title="元の提案に戻す"
        message="再提案の結果を、はじめの提案に戻します。よろしいですか？"
        confirmLabel="戻す"
        onClose={() => setConfirmRevert(false)}
        onConfirm={() => {
          setConfirmRevert(false);
          flow.revert();
        }}
      />
      <LoadingOverlay
        open={busy}
        message={flow.working === 'revert' ? '元の提案に戻しています…' : 'AI が再提案しています…'}
        description={flow.working === 'revert' ? undefined : '少し時間がかかることがあります。'}
      />
    </div>
  );
}
