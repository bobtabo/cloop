/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AiProgress, Screen } from '@/shared/components';

import { useAnalysis } from '../hooks/useAnalysis';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';

/**
 * AI 画像解析中の画面のコンポーネントです。解析の段階ごとに、進み具合を表示します。
 *
 * @returns 描画する要素
 */
export function AnalyzingScreen() {
  return (
    <RequirePhoto>
      <AnalyzingContent />
    </RequirePhoto>
  );
}

/**
 * AI 画像解析中の画面の中身のコンポーネントです。
 *
 * @returns 描画する要素
 */
function AnalyzingContent() {
  const analysis = useAnalysis();

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={analysis.back} />
      <AiProgress title="AI画像解析中" steps={analysis.steps} />
    </Screen>
  );
}
