/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, View } from 'react-native';

import { AppText, Dialog, DialogMessage, Icon, IconButton, Screen, Toolbar } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import { useHome } from '../hooks/useHome';
import { Shortcuts } from './Shortcuts';
import { HourlyTemperature } from './HourlyTemperature';
import { SuggestionHero } from './SuggestionHero';
import { WeatherSummary } from './WeatherSummary';

/**
 * ホーム画面のコンポーネントです。
 *
 * @returns 描画する要素
 */
export function HomeScreen() {
  const home = useHome();

  return (
    <Screen>
      <Toolbar
        right={
          <IconButton icon="bell" label="通知" badge={home.hasUnreadNotification} onPress={home.openNotifications} />
        }
      />
      <View style={styles.greeting}>
        <AppText size="title" weight="extrabold" accessibilityRole="header">
          {home.greeting}
        </AppText>
        <Icon name="sun" size={27} color={colors.sunStroke} fill={colors.sun} />
      </View>
      <WeatherSummary weather={home.weather} />
      <HourlyTemperature forecasts={home.hourly} />
      <SuggestionHero image={home.heroImage} onPress={home.openSuggestion} />
      <Shortcuts
        shortcuts={[
          { icon: 'closet', title: 'クローゼット', description: 'アイテムを管理', onPress: home.openCloset },
          { icon: 'history', title: '着用履歴', description: 'コーデを振り返る', onPress: home.openHistory },
        ]}
      />
      <Dialog visible={home.notificationsOpen} title="通知" onClose={home.closeNotifications}>
        <DialogMessage>{home.notification ?? '新しい通知はありません。'}</DialogMessage>
      </Dialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 14,
  },
});
