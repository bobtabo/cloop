/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ErrorDescription } from '@cloop/api';

import { AiProgress, Button, ErrorState } from '@/shared/components';

import { type AnalysisPhase, NOTHING_DETECTED } from '../hooks/useRegistration';

type AnalyzingStepProps = {
  phase: AnalysisPhase;
  error: ErrorDescription | null;
  nothingDetected: boolean;
  onRetry: () => void;
  onReselect: () => void;
};

/**
 * 解析中のコンポーネントです。
 * 進み具合（何 % かは出さない、#13）と、失敗・検出 0 件の表示を出します（#41）。
 *
 * @param props - 段階・失敗・検出 0 件か・再実行と選び直しの処理
 * @returns 描画する要素
 */
export function AnalyzingStep({ phase, error, nothingDetected, onRetry, onReselect }: AnalyzingStepProps) {
  if (nothingDetected) {
    return (
      <>
        <ErrorState message={NOTHING_DETECTED} />
        <Button label="画像を選び直す" icon="camera" variant="primary" onClick={onReselect} />
      </>
    );
  }
  if (error) {
    return (
      <>
        <ErrorState message={error.message} />
        <div className="flex flex-col gap-2.5">
          {/* 同じ操作でやり直せるときだけ、再実行を出す */}
          {error.action === 'retry' && (
            <Button label="もう一度解析する" icon="refresh" variant="primary" submit onClick={onRetry} />
          )}
          <Button label="画像を選び直す" icon="camera" onClick={onReselect} />
        </div>
      </>
    );
  }
  return (
    <AiProgress
      title="AI が解析しています"
      steps={[
        { label: '画像を送信', status: phase === 'upload' ? 'running' : 'done' },
        { label: '服を見つけて、種類・色などを判定', status: phase === 'analyze' ? 'running' : 'waiting' },
      ]}
    />
  );
}
