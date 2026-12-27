/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useState } from 'react';

import { mockImages } from '@/mocks/images';
import { mockHourlyForecast, mockWeather } from '@/mocks/data';
import { useMockStore } from '@/mocks/MockStore';

/**
 * ホーム画面のロジックです。天気はモックを返します。
 *
 * @returns 画面の状態と操作
 */
export function useHome() {
  const { hasUnreadNotification, markNotificationsRead, settings } = useMockStore();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  // ダイアログを開いた時点で未読だったか（開くと既読にするため、表示内容はこの値で決める）
  const [unreadOnOpen, setUnreadOnOpen] = useState(false);

  const weather = { ...mockWeather, area: settings.region.replace(/都$/, '') };

  return {
    greeting: 'おはようございます',
    weather,
    hourly: mockHourlyForecast,
    heroImage: mockImages.hero,
    hasUnreadNotification,
    notificationsOpen,
    /** モックの通知。未読があるときだけ表示する */
    notification: unreadOnOpen ? '今日の天気に合わせたコーディネートを提案できます。' : null,
    openNotifications: () => {
      setUnreadOnOpen(hasUnreadNotification);
      markNotificationsRead();
      setNotificationsOpen(true);
    },
    closeNotifications: () => setNotificationsOpen(false),
    /** コーディネート提案（提案条件の入力から始める） */
    openSuggestion: () => router.push('/suggest'),
    openCloset: () => router.navigate('/closet'),
    openHistory: () => router.navigate('/history'),
  };
}
