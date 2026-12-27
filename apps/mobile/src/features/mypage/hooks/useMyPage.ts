/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Lifestyle, Region } from '@cloop/shared';
import { router } from 'expo-router';
import { useState } from 'react';

import type { CategoryFilter } from '@/features/closet';
import type { AuthProvider } from '@/features/auth/types';
import { mockWardrobeThumbnails } from '@/mocks/data';
import { mockImages } from '@/mocks/images';
import { useMockStore } from '@/mocks/MockStore';
import { useToast } from '@/shared/components';

import { lifestyles, regions, type UserSettings } from '../types';

/** 選択ダイアログで変更する設定。 */
type SelectableSetting = 'region' | 'lifestyle';

type MyPageDialog =
  | { type: 'none' }
  | { type: 'provider'; provider: AuthProvider }
  | { type: 'setting'; setting: SelectableSetting }
  | { type: 'logout' }
  | { type: 'deleteAccount' };

type SettingOption = { title: string; options: readonly string[]; labelOf: (value: string) => string };

const settingOptions: Record<'region' | 'lifestyle', SettingOption> = {
  region: { title: '活動地域', options: regions, labelOf: (value) => (Region.is(value) ? Region.label(value) : value) },
  lifestyle: {
    title: 'ライフスタイル',
    options: lifestyles,
    labelOf: (value) => (Lifestyle.is(value) ? Lifestyle.label(value) : value),
  },
};

const wardrobeCategories = ['tops', 'bottoms', 'outer'] as const;

/**
 * マイページのロジック（プロバイダー連携・利用設定・ログアウト・退会のデモ）です。
 *
 * @returns 画面の状態と操作
 */
export function useMyPage() {
  const store = useMockStore();
  const { showToast } = useToast();
  const [dialog, setDialog] = useState<MyPageDialog>({ type: 'none' });
  const closeDialog = () => setDialog({ type: 'none' });
  const loggedIn = store.loggedInWith !== null;

  const wardrobe = wardrobeCategories.map((category) => ({
    category,
    image: mockWardrobeThumbnails[category],
    count: store.items.filter((item) => item.category === category).length,
  }));

  return {
    avatar: mockImages.avatar,
    loggedInWith: store.loggedInWith,
    isLinked: (provider: AuthProvider) => loggedIn && store.linkedProviders.includes(provider),
    settings: store.settings,
    wardrobe,
    dialog,
    closeDialog,

    openProvider: (provider: AuthProvider) => {
      if (!loggedIn) router.push('/login');
      else setDialog({ type: 'provider', provider });
    },
    toggleProviderLink: (provider: AuthProvider) => {
      store.toggleLinkedProvider(provider);
      closeDialog();
    },

    settingOptions,
    openSetting: (setting: SelectableSetting) => setDialog({ type: 'setting', setting }),
    selectSetting: (setting: SelectableSetting, value: string) => {
      store.updateSettings({ [setting]: value } as Partial<UserSettings>);
      closeDialog();
      showToast('設定を更新しました');
    },
    setTemperatureTendency: (value: UserSettings['temperatureTendency']) =>
      store.updateSettings({ temperatureTendency: value }),

    openWardrobe: (category: CategoryFilter) => router.navigate({ pathname: '/closet', params: { category } }),

    confirmLogout: () => setDialog({ type: 'logout' }),
    logout: () => {
      closeDialog();
      store.logout();
      router.replace('/login');
    },
    confirmDeleteAccount: () => setDialog({ type: 'deleteAccount' }),
    deleteAccount: () => {
      closeDialog();
      store.resetAccount();
      router.replace('/');
    },
    goToLogin: () => router.push('/login'),
  };
}

export type MyPageState = ReturnType<typeof useMyPage>;
