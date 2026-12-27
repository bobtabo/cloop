/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ErrorDescription } from '@cloop/api';
import Link from 'next/link';

import { AiProgress, Button, ErrorState } from '@/shared/components';

type SuggestingStepProps = {
  error: ErrorDescription | null;
  onRetry: () => void;
  onBack: () => void;
};

/**
 * 提案中のコンポーネントです。進み具合（何 % かは出さない。#13）と、失敗の表示を出します（#41）。
 *
 * @param props - 失敗・再実行と条件に戻る処理
 * @returns 描画する要素
 */
export function SuggestingStep({ error, onRetry, onBack }: SuggestingStepProps) {
  if (error) {
    return (
      <div className="flex flex-col gap-2.5">
        <ErrorState message={error.message} />
        {error.action === 'retry' && (
          <Button label="もう一度提案する" icon="refresh" variant="primary" submit onClick={onRetry} />
        )}
        {error.action === 'settings' && (
          <Link href="/mypage" className="text-center font-bold text-primary underline">
            マイページで活動地域を設定する
          </Link>
        )}
        <Button label="条件を変更する" onClick={onBack} />
      </div>
    );
  }
  return (
    <AiProgress
      title="AI がコーディネートを考えています"
      steps={[
        { label: '天気予報と手持ちのアイテムを確認', status: 'done' },
        { label: 'コーディネートを提案', status: 'running' },
      ]}
    />
  );
}
