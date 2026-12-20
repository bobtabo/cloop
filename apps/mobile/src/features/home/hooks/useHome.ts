import { router } from 'expo-router';
import { useState } from 'react';

import { mockImages } from '@/mocks/images';
import { mockOutfits, mockWeather } from '@/mocks/data';
import { useMockStore } from '@/mocks/MockStore';

/** ホーム画面のロジック。天気・おすすめはモックを返す。 */
export function useHome() {
  const { hasUnreadNotification, markNotificationsRead, settings } = useMockStore();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const weather = { ...mockWeather, area: settings.region.replace(/都$/, '') };

  return {
    greeting: 'おはようございます',
    weather,
    heroImage: mockImages.hero,
    recommendations: mockOutfits,
    hasUnreadNotification,
    notificationsOpen,
    openNotifications: () => {
      markNotificationsRead();
      setNotificationsOpen(true);
    },
    closeNotifications: () => setNotificationsOpen(false),
    openOutfit: (index: number) => router.push({ pathname: '/outfit', params: { index: String(index) } }),
    openCloset: () => router.navigate('/closet'),
    openHistory: () => router.navigate('/history'),
  };
}
