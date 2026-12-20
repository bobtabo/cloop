import { AiProgress, Screen, ScreenHeader } from '@/shared/components';

import { useSuggestionProgress } from '../hooks/useSuggestionProgress';

/** コーディネート提案中の画面。AI の提案の段階ごとに進み具合を表示する。 */
export function SuggestionProgressScreen() {
  const progress = useSuggestionProgress();

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="コーディネート提案" onBack={progress.back} />
      <AiProgress title="コーディネート提案中" steps={progress.steps} />
    </Screen>
  );
}
