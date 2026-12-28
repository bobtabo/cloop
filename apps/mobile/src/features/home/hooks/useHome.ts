/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { SETUP_ROUTE } from '@/features/auth';
import { mockImages } from '@/mocks/images';
import { useMockStore } from '@/mocks/MockStore';
import { useToday } from '@/shared/hooks/useToday';

import { useWeather } from './useWeather';

/**
 * ホーム画面のロジックです。
 * 今日の天気予報（利用設定の活動地域）を読み込みます。
 *
 * @returns 画面の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useHome() {
  const { hasUnreadNotification, markNotificationsRead } = useMockStore();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  // ダイアログを開いた時点で未読だったか（開くと既読にするため、表示内容はこの値で決める）
  const [unreadOnOpen, setUnreadOnOpen] = useState(false);
  // 開いたまま日付が変わったら、新しい日の予報を読み込む
  const weather = useWeather(useToday(), null);

  // マイページで活動地域を変えて戻ったときに、読み込み直す（はじめに開いたときは読み込み中のため除く）
  const shown = useRef(false);
  // 日付が変わったときは useWeather が読み込むため、フォーカスの処理は変えない（いまの refresh は ref で読む）
  const refresh = useRef(weather.refresh);
  useEffect(() => {
    refresh.current = weather.refresh;
  }, [weather.refresh]);
  useFocusEffect(
    useCallback(() => {
      if (shown.current) refresh.current();
      shown.current = true;
    }, []),
  );

  return {
    greeting: 'おはようございます',
    weather: weather.state,
    reloadWeather: weather.reload,
    /** 活動地域を設定する（設定したらホームに戻る） */
    openRegionSetting: () => router.push(SETUP_ROUTE),
    heroImage: mockImages.hero,
    hasUnreadNotification,
    notificationsOpen,
    /**
     * モックの通知。
     * 未読があるときだけ表示する
     */
    notification: unreadOnOpen ? '今日の天気に合わせたコーディネートを提案できます。' : null,
    /** お知らせを開き、既読にします。 */
    openNotifications: () => {
      setUnreadOnOpen(hasUnreadNotification);
      markNotificationsRead();
      setNotificationsOpen(true);
    },
    /** お知らせを閉じます。 */
    closeNotifications: () => setNotificationsOpen(false),
    /** コーディネート提案（提案条件の入力から始める） */
    openSuggestion: () => router.push('/suggest'),
    /** クローゼットを開きます。 */
    openCloset: () => router.navigate('/closet'),
    /** 着用履歴を開きます。 */
    openHistory: () => router.navigate('/history'),
  };
}
