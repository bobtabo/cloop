/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { cx } from '../lib/cx';
import { Icon } from './Icon';
import { Spinner } from './Spinner';

export type ProgressStep = { label: string; status: 'done' | 'running' | 'waiting' };

type AiProgressProps = {
  /** 画面の見出し（例: AI画像解析中） */
  title: string;
  steps: ProgressStep[];
};

const statusLabel = { done: '完了', running: '処理中', waiting: '待機中' } as const;

/**
 * 非同期のジョブ（画像解析・提案）の進み具合を表示するコンポーネントです（#41）。
 * 何 % かは出しません（#13）。
 *
 * @param props - 見出し・手順の一覧
 * @returns 描画する要素
 */
export function AiProgress({ title, steps }: AiProgressProps) {
  return (
    <section aria-labelledby="ai-progress-title" aria-busy="true">
      <h1 id="ai-progress-title" className="mb-4 text-center text-xxl font-extrabold">
        {title}
      </h1>
      <div className="my-6 flex flex-col items-center gap-6">
        <div className="relative flex size-26 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Icon name="bot" size={64} strokeWidth={1.6} />
          <span className="absolute top-2 right-1">
            <Icon name="sparkle" size={22} />
          </span>
        </div>
        <Spinner />
      </div>
      <ol className="mx-auto mt-3 flex w-fit flex-col gap-3" aria-live="polite">
        {steps.map((step) => (
          <li key={step.label} className="flex items-center gap-3">
            <span className="flex w-6 justify-center text-primary">
              {step.status === 'done' && <Icon name="check" size={20} strokeWidth={2.4} />}
              {step.status === 'running' && <Spinner size="sm" />}
              {step.status === 'waiting' && (
                <span className="size-3.5 rounded-full border-[1.5px] border-dashed border-text-muted" />
              )}
            </span>
            <span className={cx('text-md', step.status === 'waiting' ? 'text-text-muted' : 'font-bold text-text')}>
              {step.label}
              <span className="sr-only">：{statusLabel[step.status]}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
