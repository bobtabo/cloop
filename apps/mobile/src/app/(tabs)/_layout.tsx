/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Tabs } from 'expo-router';

import { AppText, Icon, type IconName } from '@/shared/components';
import { colors } from '@/shared/theme';

const tabs: { name: string; title: string; icon: IconName; filledWhenActive?: boolean }[] = [
  { name: 'home', title: 'ホーム', icon: 'home', filledWhenActive: true },
  { name: 'closet', title: 'クローゼット', icon: 'closet' },
  { name: 'history', title: '着用履歴', icon: 'history' },
  { name: 'mypage', title: 'マイページ', icon: 'profile', filledWhenActive: true },
];

/**
 * メインメニュー（下部のタブ）のレイアウトのコンポーネントです。
 *
 * @returns 描画する要素
 */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
        tabBarItemStyle: { paddingTop: 5 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ focused, color }) => (
              <Icon
                name={tab.icon}
                size={26}
                color={color}
                fill={focused && tab.filledWhenActive ? color : undefined}
              />
            ),
            tabBarLabel: ({ focused, color }) => (
              <AppText size="sm" weight={focused ? 'extrabold' : 'semibold'} color={color}>
                {tab.title}
              </AppText>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
