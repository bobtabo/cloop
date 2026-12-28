/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, formatJapaneseDate, Region, Scene } from '@cloop/shared';

import { EvaluationFields } from '@/features/history';
import { Button, Icon } from '@/shared/components';

import type { SuggestionFlow } from '../hooks/useSuggestion';

/**
 * 提案結果からの着用履歴の登録のコンポーネントです。
 * 着用日・活動地域・シーン・アイテムは提案のものを使い、評価（任意）を入力します（#41）。
 *
 * @param props - 提案の流れ
 * @returns 描画する要素
 */
export function RecordStep({ flow }: { flow: SuggestionFlow }) {
  const { set, record } = flow;
  if (!set) return null;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        flow.submitRecord();
      }}
    >
      <section aria-label="着用した服装" className="flex flex-col gap-1.5 rounded-xl bg-surface p-3 shadow-card">
        <p className="flex items-center gap-2 text-sm">
          <Icon name="calendar" size={18} />
          {formatJapaneseDate(set.condition.target_date, { weekday: true })}
        </p>
        <p className="flex items-center gap-2 text-sm">
          <Icon name="pin" size={18} />
          {Region.label(set.condition.region ?? set.weather.region)}
          {set.condition.scene ? `・${Scene.label(set.condition.scene)}` : ''}
        </p>
        <ul className="mt-1 flex flex-col gap-0.5">
          {flow.items.map((item) => (
            <li key={item.id} className="text-sm">
              <span className="text-text-muted">{Category.label(item.category)}：</span>
              <span className="font-bold">{item.name}</span>
            </li>
          ))}
        </ul>
      </section>
      <EvaluationFields value={record} disabled={flow.recording} errors={flow.recordErrors} onChange={flow.setRecord} />
      {flow.recordError && (
        <p role="alert" className="text-sm font-bold text-danger">
          {flow.recordError.message}
        </p>
      )}
      <Button type="submit" label="登録する" variant="primary" size="lg" submit busy={flow.recording} />
    </form>
  );
}
