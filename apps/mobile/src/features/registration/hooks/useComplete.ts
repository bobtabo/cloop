import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler } from 'react-native';

import { useRegistration } from './useRegistration';

/** クローゼット一覧（タブ）に戻り、登録フローを閉じる */
const closeFlow = () => router.dismissTo('/closet');

/** 登録完了画面のロジック。戻る操作では、登録フローの途中ではなくクローゼットへ戻す。 */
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
