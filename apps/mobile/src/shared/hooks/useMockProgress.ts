/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useEffect, useEffectEvent, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import type { ProgressStep } from '@/shared/components';

/** モックの処理で、1 段階にかける時間（ミリ秒） */
const STEP_DURATION = 900;

/**
 * AI の処理の進み具合（モック）を扱います。
 * 段階ごとに一定時間待って次へ進め、すべて終わったら onComplete を呼びます。
 * バックエンド連携後は、API の応答に合わせて進めます。
 *
 * @param labels - 段階の名前
 * @param completedMessage - 終わったときの文言
 * @param onComplete - すべて終わったときの処理
 * @returns 段階ごとの進み具合
 */
export function useMockProgress(labels: readonly string[], completedMessage: string, onComplete: () => void) {
  const [completed, setCompleted] = useState(0);
  // 完了時の処理は最新のものを呼ぶ（タイマーの再設定はしない）
  const complete = useEffectEvent(onComplete);

  useEffect(() => {
    // 進み具合は見た目だけで変わるため、スクリーンリーダーにも段階が変わったことを伝える
    const running = labels[completed];
    AccessibilityInfo.announceForAccessibility(running ? `${running}中` : completedMessage);
    if (completed >= labels.length) {
      complete();
      return;
    }
    const timer = setTimeout(() => setCompleted((current) => current + 1), STEP_DURATION);
    return () => clearTimeout(timer);
  }, [completed, labels, completedMessage]);

  return labels.map<ProgressStep>((label, index) => ({
    label,
    status: index < completed ? 'done' : index === completed ? 'running' : 'waiting',
  }));
}
