/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { AccessibilityInfo } from 'react-native';

import type { ProgressStep } from '@/shared/components';

import { analysisSteps } from '../types';
import { NOTHING_DETECTED, useRegistration } from './useRegistration';

/**
 * 解析中の画面のロジックです。
 * 開いたら解析を始め、終わったら登録対象の選択に進みます。
 * 進み具合の % は出さず、いまの段階だけを出します（#13）。
 *
 * @returns 状態と操作
 */
export function useAnalysis() {
  const registration = useRegistration();
  const { analysis } = registration;

  const start = useEffectEvent(() => {
    if (registration.analysis.type !== 'running') registration.analyze();
  });
  // 画面を離れたら（Android の戻る・スワイプを含む）、解析を待つのをやめる
  const stop = useEffectEvent(() => {
    if (registration.analysis.type === 'running') registration.cancelAnalysis();
  });
  useEffect(() => {
    start();
    return () => stop();
  }, []);

  const finished = analysis.type === 'done';
  useEffect(() => {
    if (finished) router.replace('/items/new/select');
  }, [finished]);

  const phase = analysis.type === 'running' ? analysis.phase : null;
  const runningIndex = analysisSteps.findIndex((step) => step.phase === phase);
  useEffect(() => {
    // 進み具合は見た目だけで変わるため、スクリーンリーダーにも段階が変わったことを伝える
    const step = analysisSteps[runningIndex];
    if (step) AccessibilityInfo.announceForAccessibility(`${step.label}中`);
  }, [runningIndex]);

  const steps = analysisSteps.map<ProgressStep>((step, index) => ({
    label: step.label,
    status: index < runningIndex ? 'done' : index === runningIndex ? 'running' : 'waiting',
  }));

  return {
    steps,
    /** 解析の失敗（再実行・画像の選び直しができる） */
    error: analysis.type === 'failed' ? analysis.error : null,
    /** 何も検出できなかったときの案内 */
    empty: analysis.type === 'empty' ? NOTHING_DETECTED : null,
    retry: registration.analyze,
    /** 画像の確認に戻って選び直す */
    back: () => {
      registration.cancelAnalysis();
      router.back();
    },
  };
}
