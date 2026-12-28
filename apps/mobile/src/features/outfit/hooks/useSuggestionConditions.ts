/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { addDays, formatShortDate, Region, Scene } from '@cloop/shared';

import { router } from 'expo-router';

import { useState } from 'react';

import { MAX_PICKED_ITEMS, type SuggestionDay } from '../types';
import { useSuggestionFlow } from './useSuggestionFlow';

type ConditionDialog = 'area' | 'scene' | 'want' | 'avoid' | null;

/** 着用シーンを指定しないときの選択肢。 */
export const NO_SCENE = 'none' as const;

/** 着用シーンの選択肢（指定しないを含む）。 */
const SCENE_OPTIONS: readonly (Scene | typeof NO_SCENE)[] = [NO_SCENE, ...Scene.codes];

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
    /** アイテムの登録を開きます。 */
    openRegistration: () => router.push('/items/new'),
    day: flow.day,
    setDay: flow.setDay,
    dayOptions,
    region: flow.region,
    regionLabel: flow.region ? Region.label(flow.region) : '選択してください',
    areas: Region.codes,
    /**
     * 活動地域を変え、選ぶダイアログを閉じます。
     *
     * @param value - 活動地域
     */
    setRegion: (value: Region) => {
      flow.setRegion(value);
      setDialog(null);
    },
    scene: flow.scene ?? NO_SCENE,
    sceneLabel: flow.scene ? Scene.label(flow.scene) : '指定しない',
    scenes: SCENE_OPTIONS,
    /**
     * 着用シーンの表示名を返します。
     *
     * @param value - 着用シーン（指定しないことも選べます）
     * @returns 表示名
     */
    sceneLabelOf: (value: Scene | typeof NO_SCENE) => (value === NO_SCENE ? '指定しない' : Scene.label(value)),
    /**
     * 着用シーンを変え、選ぶダイアログを閉じます。
     *
     * @param value - 着用シーン（指定しないことも選べます）
     */
    setScene: (value: Scene | typeof NO_SCENE) => {
      flow.setScene(value === NO_SCENE ? null : value);
      setDialog(null);
    },
    wanted: flow.wanted,
    toggleWanted: flow.toggleWanted,
    avoided: flow.avoided,
    toggleAvoided: flow.toggleAvoided,
    maxPicked: MAX_PICKED_ITEMS,
    dialog,
    /**
     * 条件を選ぶダイアログを開きます。
     *
     * @param next - 開くダイアログ
     */
    openDialog: (next: Exclude<ConditionDialog, null>) => setDialog(next),
    /** 開いているダイアログを閉じます。 */
    closeDialog: () => setDialog(null),
    /** 続きを見られる前回の提案結果があるか */
    hasPrevious: flow.previous !== null,
    /** 前回の提案結果を開きます。 */
    showPrevious: () => {
      if (flow.showPrevious()) router.push('/suggest/proposal');
    },
    /** 前の画面に戻ります。 */
    back: () => router.back(),
    /** 入力した条件で提案を始めます（活動地域が未設定なら、先に選んでもらいます）。 */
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
