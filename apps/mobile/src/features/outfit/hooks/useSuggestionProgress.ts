/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { AccessibilityInfo } from 'react-native';

import type { ProgressStep } from '@/shared/components';

import { suggestionSteps } from '../types';
import { useSuggestionFlow } from './useSuggestionFlow';

/**
 * コーディネート提案中の画面のロジックです。
 * 開いたら提案を始め、終わったら提案の画面へ進みます
 * （戻ったときに提案をやり直さないよう、履歴を置き換えます）。
 * 進み具合の % は出さず、いまの段階だけを出します（#13）。
 *
 * @returns 状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionProgress() {
  const flow = useSuggestionFlow();
  const { suggestion } = flow;

  const start = useEffectEvent(() => {
    if (flow.suggestion.type !== 'running') flow.suggest();
  });
  // 画面を離れたら（Android の戻る・スワイプを含む）、提案を待つのをやめる
  const stop = useEffectEvent(() => {
    if (flow.suggestion.type === 'running') flow.cancelSuggest();
  });
  useEffect(() => {
    start();
    return () => stop();
  }, []);

  const finished = suggestion.type === 'done';
  useEffect(() => {
    if (finished) router.replace('/suggest/proposal');
  }, [finished]);

  const phase = suggestion.type === 'running' ? suggestion.phase : null;
  const runningIndex = suggestionSteps.findIndex((step) => step.phase === phase);
  useEffect(() => {
    // 進み具合は見た目だけで変わるため、スクリーンリーダーにも段階が変わったことを伝える
    const step = suggestionSteps[runningIndex];
    if (step) AccessibilityInfo.announceForAccessibility(`${step.label}中`);
  }, [runningIndex]);

  const steps = suggestionSteps.map<ProgressStep>((step, index) => ({
    label: step.label,
    status: index < runningIndex ? 'done' : index === runningIndex ? 'running' : 'waiting',
  }));

  return {
    steps,
    error: suggestion.type === 'failed' ? suggestion.error : null,
    retry: flow.suggest,
    /** 条件の入力に戻る */
    back: () => {
      flow.cancelSuggest();
      router.back();
    },
  };
}
