/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AiProgress, Screen, ScreenHeader } from '@/shared/components';

import { useSuggestionProgress } from '../hooks/useSuggestionProgress';

/**
 * コーディネート提案中の画面のコンポーネントです。AI の提案の段階ごとに、進み具合を表示します。
 *
 * @returns 描画する要素
 */
export function SuggestionProgressScreen() {
  const progress = useSuggestionProgress();

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="コーディネート提案" onBack={progress.back} />
      <AiProgress title="コーディネート提案中" steps={progress.steps} />
    </Screen>
  );
}
