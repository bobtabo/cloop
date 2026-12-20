import { AiProgress, Screen } from '@/shared/components';

import { useAnalysis } from '../hooks/useAnalysis';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';

/** AI 画像解析中の画面。解析の段階ごとに進み具合を表示する。 */
export function AnalyzingScreen() {
  return (
    <RequirePhoto>
      <AnalyzingContent />
    </RequirePhoto>
  );
}

function AnalyzingContent() {
  const analysis = useAnalysis();

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={analysis.back} />
      <AiProgress title="AI画像解析中" steps={analysis.steps} />
    </Screen>
  );
}
