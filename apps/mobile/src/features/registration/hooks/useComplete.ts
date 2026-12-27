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
 * 登録の流れを閉じて、クローゼットに戻ります。
 */
const closeFlow = () => router.dismissTo('/closet');

/**
 * 登録完了の画面のロジックです。
 *
 * @returns 状態と操作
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
