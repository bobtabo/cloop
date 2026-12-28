/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Category, formatJapaneseDate, Region, Scene } from '@cloop/shared';
import { useId, useState } from 'react';

import { Button, ConfirmDialog, Dialog, EmptyState, IconButton, LoadingOverlay, Panel } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { ItemThumb } from '@/features/closet';

import type { SuggestionFlow } from '../hooks/useSuggestion';

/**
 * 提案結果のコンポーネントです。
 * 全身コーディネートの案・提案理由・カテゴリー別候補を出し、
 * 再提案（全体／アイテムを指定して変える・残す／カテゴリー）・手動の差し替え・元の提案に戻す・着用履歴の登録へ進めます（#2・#41）。
 *
 * @param props - 提案の流れ
 * @returns 描画する要素
 */
export function ResultStep({ flow }: { flow: SuggestionFlow }) {
  const [picker, setPicker] = useState<'change_items' | 'keep_items' | null>(null);
  const [targets, setTargets] = useState<number[]>([]);
  const [confirmRevert, setConfirmRevert] = useState(false);
  const ids = useId();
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

  const openPicker = (pattern: 'change_items' | 'keep_items') => {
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
      {flow.outfits.length > 1 && (
        <div role="tablist" aria-label="コーディネートの案" className="flex gap-1.5">
          {flow.outfits.map((_, index) => (
            <button
              key={index}
              id={`${ids}-tab-${index}`}
              type="button"
              role="tab"
              aria-controls={`${ids}-panel`}
              aria-selected={flow.outfitIndex === index}
              onClick={() => flow.selectOutfit(index)}
              className={cx(
                'min-h-[44px] flex-1 rounded-full border font-bold',
                flow.outfitIndex === index
                  ? 'border-primary bg-primary text-text-on-primary'
                  : 'border-border-control bg-surface-bright',
              )}
            >
              案 {index + 1}
            </button>
          ))}
        </div>
      )}
      <section
        id={`${ids}-panel`}
        aria-label="コーディネート"
        {...(flow.outfits.length > 1 ? { role: 'tabpanel', 'aria-describedby': `${ids}-tab-${flow.outfitIndex}` } : {})}
        className="rounded-xl bg-surface p-3 shadow-card"
      >
        {flow.customized && (
          <p className="mb-2 flex items-center justify-between">
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-text-on-primary">
              入れ替えあり
            </span>
            <button
              type="button"
              className="min-h-[44px] px-2 text-sm font-bold text-primary"
              onClick={flow.resetCustom}
            >
              提案に戻す
            </button>
          </p>
        )}
        <ul className="grid grid-cols-2 gap-2">
          {flow.items.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <ItemThumb imageUrl={item.image_url} className="size-14" />
              <span className="flex flex-col">
                <span className="text-xs text-text-muted">{Category.label(item.category)}</span>
                <span className="text-sm font-bold">{item.name}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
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
      <Panel title="アイテム候補" icon="shirt">
        <p className="pb-2 text-xs text-text-muted">
          候補を選ぶと、同じカテゴリーのアイテムと入れ替えます。選択中のアイテムをもう一度選ぶと外します。
        </p>
        <div className="flex flex-col gap-3 pb-3">
          {set.latest.candidates.map((group) => (
            <section key={group.category} aria-label={`${Category.label(group.category)}の候補`}>
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold">{Category.label(group.category)}</h3>
                <IconButton
                  icon="refresh"
                  label={`${Category.label(group.category)}の候補を出し直す`}
                  disabled={busy}
                  onClick={() => flow.regenerate({ pattern: 'category', category: group.category })}
                />
              </div>
              <ul className="grid grid-cols-3 gap-2">
                {group.items.map((item) => {
                  const selected = flow.items.some((value) => value.id === item.id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        disabled={busy}
                        onClick={() => flow.toggleCandidate(item)}
                        className={cx(
                          'flex w-full flex-col items-center gap-1 rounded-md border-2 p-1 text-xs',
                          selected ? 'border-primary font-bold' : 'border-transparent',
                        )}
                      >
                        <ItemThumb imageUrl={item.image_url} className="aspect-square w-full" />
                        <span className="line-clamp-1">{item.name}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </Panel>
      <Panel title="再提案" icon="refresh">
        <div className="flex flex-col gap-2 pb-3">
          <Button
            label="コーディネート全体を変える"
            icon="refresh"
            disabled={busy}
            onClick={() => flow.regenerate({ pattern: 'all' })}
          />
          <Button
            label="アイテムを指定して変える"
            icon="shirt"
            disabled={busy}
            onClick={() => openPicker('change_items')}
          />
          <Button label="アイテムを指定して残す" icon="lock" disabled={busy} onClick={() => openPicker('keep_items')} />
          {flow.changed && (
            <Button label="元の提案に戻す" icon="back" disabled={busy} onClick={() => setConfirmRevert(true)} />
          )}
        </div>
      </Panel>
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
      <Dialog
        open={picker !== null}
        title={picker === 'keep_items' ? '残すアイテム' : '変えるアイテム'}
        onClose={() => setPicker(null)}
        submit={{
          label: '再提案する',
          icon: 'sparkle',
          disabled: targets.length === 0,
          onClick: () => {
            if (!picker) return;
            flow.regenerate({ pattern: picker, outfit_index: flow.outfitIndex, item_ids: targets });
            setPicker(null);
          },
        }}
      >
        <p className="mb-2 text-sm text-text-muted">AI が提案したコーディネートのアイテムから選んでください。</p>
        <ul className="flex flex-col gap-1.5">
          {outfit.items.map((item) => (
            <li key={item.id}>
              <label className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-md border border-border-soft px-2">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={targets.includes(item.id)}
                  onChange={() =>
                    setTargets((list) =>
                      list.includes(item.id) ? list.filter((id) => id !== item.id) : [...list, item.id],
                    )
                  }
                />
                <ItemThumb imageUrl={item.image_url} className="size-10" />
                <span className="flex flex-col">
                  <span className="text-xs text-text-muted">{Category.label(item.category)}</span>
                  <span className="font-bold">{item.name}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </Dialog>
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
