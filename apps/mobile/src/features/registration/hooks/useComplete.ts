/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler } from 'react-native';

import { useRegistration } from './useRegistration';

/**
 * クローゼット一覧（タブ）に戻り、登録フローを閉じます。
 *
 * @returns router.dismissTo の戻り値
 */
const closeFlow = () => router.dismissTo('/closet');

/**
 * 登録完了画面のロジックです。戻る操作では、登録フローの途中ではなくクローゼットへ戻します。
 *
 * @returns 画面の状態と操作
 */
export function useComplete() {
  const registration = useRegistration();
  // 表示中に状態がリセットされても（続けて登録する）、登録したアイテムを表示し続ける
  const [registered] = useState(registration.registered);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        closeFlow();
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  return {
    registered,
    close: closeFlow,
    /** 続けて登録する（登録方法の選択から始め直す） */
    registerMore: () => {
      registration.reset();
      router.dismissTo('/items/new');
    },
  };
}
