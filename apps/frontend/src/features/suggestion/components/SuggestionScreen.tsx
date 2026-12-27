/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import Link from 'next/link';

import { Icon, IconButton } from '@/shared/components';

import { type SuggestionStep, useSuggestion } from '../hooks/useSuggestion';
import { ConditionStep } from './ConditionStep';
import { RecordedStep } from './RecordedStep';
import { RecordStep } from './RecordStep';
import { ResultStep } from './ResultStep';
import { SuggestingStep } from './SuggestingStep';

/** 段階ごとの見出しと、戻る先（なければ戻る操作を出さない）。 */
const STEPS: Record<SuggestionStep, { title: string; back: SuggestionStep | null }> = {
  condition: { title: 'コーディネート提案', back: null },
  suggesting: { title: '提案中', back: null },
  result: { title: '提案結果', back: 'condition' },
  record: { title: '着用履歴の登録', back: 'result' },
  recorded: { title: '登録完了', back: null },
};

/**
 * コーディネート提案の画面のコンポーネントです（#41。条件 → 提案中 → 提案結果 → 着用履歴の登録 → 登録完了）。
 *
 * @returns 描画する要素
 */
export function SuggestionScreen() {
  const flow = useSuggestion();
  const { title, back } = STEPS[flow.step];
  const busy = flow.working !== null || flow.recording;
  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        {back ? (
          <IconButton icon="back" label="前の画面へ戻る" disabled={busy} onClick={() => flow.goTo(back)} />
        ) : flow.step === 'condition' ? (
          <Link
            href="/home"
            aria-label="ホームへ戻る"
            className="flex size-11 items-center justify-center rounded-full"
          >
            <Icon name="back" />
          </Link>
        ) : null}
        <h1 className="text-title font-extrabold">{title}</h1>
      </div>
      {flow.step === 'condition' && <ConditionStep flow={flow} />}
      {flow.step === 'suggesting' && (
        <SuggestingStep error={flow.suggestError} onRetry={flow.suggest} onBack={() => flow.goTo('condition')} />
      )}
      {flow.step === 'result' && <ResultStep flow={flow} />}
      {flow.step === 'record' && <RecordStep flow={flow} />}
      {flow.step === 'recorded' && <RecordedStep />}
    </>
  );
}
