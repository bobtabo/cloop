import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { analysisSteps } from '../types';

/** モックの解析で、1 段階にかける時間（ミリ秒） */
const STEP_DURATION = 900;

/**
 * AI 画像解析中の画面のロジック。解析はモックで、段階ごとに一定時間待って完了にする。
 * 完了したら登録対象の選択画面へ進む（戻ったときに解析をやり直さないよう、履歴を置き換える）。
 */
export function useAnalysis() {
  const [completed, setCompleted] = useState(0);

  useEffect(() => {
    // 進み具合は見た目だけで変わるため、スクリーンリーダーにも段階が変わったことを伝える
    const running = analysisSteps[completed];
    AccessibilityInfo.announceForAccessibility(running ? `${running}中` : '解析が完了しました');
    if (completed >= analysisSteps.length) {
      router.replace('/items/new/select');
      return;
    }
    const timer = setTimeout(() => setCompleted((current) => current + 1), STEP_DURATION);
    return () => clearTimeout(timer);
  }, [completed]);

  return {
    steps: analysisSteps.map((label, index) => ({
      label,
      status: index < completed ? 'done' : index === completed ? 'running' : 'waiting',
    })) as { label: string; status: 'done' | 'running' | 'waiting' }[],
    back: () => router.back(),
  };
}
