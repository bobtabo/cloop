import { router } from 'expo-router';
import { useState } from 'react';

import { mockImages } from '@/mocks/images';
import { mockOutfits, mockWeather } from '@/mocks/data';
import { useMockStore } from '@/mocks/MockStore';

/** ホーム画面のロジック。天気・おすすめはモックを返す。 */
export function useHome() {
  const { hasUnreadNotification, markNotificationsRead, settings } = useMockStore();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  // ダイアログを開いた時点で未読だったか（開くと既読にするため、表示内容はこの値で決める）
  const [unreadOnOpen, setUnreadOnOpen] = useState(false);

  const weather = { ...mockWeather, area: settings.region.replace(/都$/, '') };

  return {
    greeting: 'おはようございます',
    weather,
    heroImage: mockImages.hero,
    recommendations: mockOutfits,
    hasUnreadNotification,
    notificationsOpen,
    /** モックの通知。未読があるときだけ表示する */
    notification: unreadOnOpen ? '今日のおすすめコーデが届いています。' : null,
    openNotifications: () => {
      setUnreadOnOpen(hasUnreadNotification);
      markNotificationsRead();
      setNotificationsOpen(true);
    },
    closeNotifications: () => setNotificationsOpen(false),
    /** コーディネート提案（提案条件の入力から始める） */
    openSuggestion: () => router.push('/suggest'),
    openOutfit: (index: number) => router.push({ pathname: '/outfit', params: { index: String(index) } }),
    openCloset: () => router.navigate('/closet'),
    openHistory: () => router.navigate('/history'),
  };
}
