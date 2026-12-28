/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { addDays, Region, Scene } from '@cloop/shared';
import { router } from 'expo-router';
import { useState } from 'react';

import { formatShortDate } from '@/features/history/types/date';
import { regions } from '@/features/mypage/types';

import { MAX_PICKED_ITEMS, type RegionCode, type SceneCode, type SuggestionDay } from '../types';
import { useSuggestionFlow } from './useSuggestionFlow';

type ConditionDialog = 'area' | 'scene' | 'want' | 'avoid' | null;

/** 着用シーンを指定しないときの選択肢。 */
export const NO_SCENE = 'none' as const;

/** 着用シーンの選択肢（指定しないを含む）。 */
const SCENE_OPTIONS: readonly (SceneCode | typeof NO_SCENE)[] = [NO_SCENE, ...Scene.codes];

/**
 * 提案条件の入力画面のロジックです（#2 §2.2）。
 * 活動地域は利用設定の活動地域を初めの値にします。
 *
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useSuggestionConditions() {
  const flow = useSuggestionFlow();
  const [dialog, setDialog] = useState<ConditionDialog>(null);

  const dayOptions: { value: SuggestionDay; label: string }[] = [
    { value: 'today', label: `今日 ${formatShortDate(flow.currentDay)}` },
    { value: 'tomorrow', label: `明日 ${formatShortDate(addDays(flow.currentDay, 1))}` },
  ];

  return {
    notice: flow.notice,
    /** クローゼットにアイテムが無く、提案できない */
    closetEmpty: flow.closetEmpty,
    openRegistration: () => router.push('/items/new'),
    day: flow.day,
    setDay: flow.setDay,
    dayOptions,
    region: flow.region,
    regionLabel: flow.region ? Region.label(flow.region) : '選択してください',
    areas: regions as readonly RegionCode[],
    setRegion: (value: RegionCode) => {
      flow.setRegion(value);
      setDialog(null);
    },
    scene: flow.scene ?? NO_SCENE,
    sceneLabel: flow.scene ? Scene.label(flow.scene) : '指定しない',
    scenes: SCENE_OPTIONS,
    sceneLabelOf: (value: SceneCode | typeof NO_SCENE) => (value === NO_SCENE ? '指定しない' : Scene.label(value)),
    setScene: (value: SceneCode | typeof NO_SCENE) => {
      flow.setScene(value === NO_SCENE ? null : value);
      setDialog(null);
    },
    wanted: flow.wanted,
    toggleWanted: flow.toggleWanted,
    avoided: flow.avoided,
    toggleAvoided: flow.toggleAvoided,
    maxPicked: MAX_PICKED_ITEMS,
    dialog,
    openDialog: (next: Exclude<ConditionDialog, null>) => setDialog(next),
    closeDialog: () => setDialog(null),
    /** 続きを見られる前回の提案結果があるか */
    hasPrevious: flow.previous !== null,
    showPrevious: () => {
      if (flow.showPrevious()) router.push('/suggest/proposal');
    },
    back: () => router.back(),
    submit: () => {
      // 活動地域が決まっていなければ、先に選んでもらう
      if (!flow.region) {
        setDialog('area');
        return;
      }
      // AI の提案中の画面を挟み、完了したら提案の画面へ進む（前の提案の完了で進まないよう、状態を消してから開く）
      flow.resetSuggestion();
      router.push('/suggest/analyzing');
    },
  };
}
