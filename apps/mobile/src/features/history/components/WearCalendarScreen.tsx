/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { formatJapaneseDate } from '@cloop/shared';
import { describeApiError } from '@cloop/api';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { AppText, ErrorState, IconButton, ItemCollage, Screen, ScreenHeader } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useWearCalendar, type CalendarDay } from '../hooks/useWearCalendar';
import { formatMonth, weekdayLabels } from '../types/date';

/**
 * 曜日の文字色（日曜は赤、土曜は青）を返します。
 *
 * @param weekday - 曜日（0：日曜）
 * @returns 文字色
 */
const weekdayColor = (weekday: number) =>
  weekday === 0 ? colors.sunday : weekday === 6 ? colors.saturday : colors.text;

/**
 * 着用履歴カレンダーのコンポーネントです。
 * 月単位で、日付ごとの着用アイテムを表示します（#3 §5.2）。
 *
 * @returns 描画する要素
 */
export function WearCalendarScreen() {
  const calendar = useWearCalendar();

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="着用履歴（カレンダー）" onBack={calendar.back} />
      <View style={styles.monthBar}>
        <IconButton icon="back" label="前の月" onPress={calendar.prevMonth} />
        <AppText size="xl" weight="extrabold" accessibilityRole="header" accessibilityLiveRegion="polite">
          {formatMonth(calendar.month)}
        </AppText>
        <IconButton icon="right" label="次の月" onPress={calendar.nextMonth} />
      </View>
      {calendar.state.type === 'error' && (
        <ErrorState message={describeApiError(calendar.state.error).message} onRetry={calendar.reload} />
      )}
      {calendar.state.type === 'loading' && (
        <ActivityIndicator color={colors.primary} accessibilityLabel="着用履歴を読み込み中" style={styles.loading} />
      )}
      <View style={styles.calendar}>
        <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {weekdayLabels.map((label, index) => (
            <AppText
              key={label}
              size="md"
              weight="bold"
              align="center"
              color={weekdayColor(index)}
              style={styles.weekday}
            >
              {label}
            </AppText>
          ))}
        </View>
        {calendar.weeks.map((week) => (
          <View key={week[0].date} style={styles.week}>
            {week.map((day) => (
              <DayCell key={day.date} day={day} onPress={() => calendar.openDay(day)} />
            ))}
          </View>
        ))}
      </View>
    </Screen>
  );
}

/**
 * カレンダーの 1 日のコンポーネントです。
 *
 * @param props - 日・押したときの処理
 * @returns 描画する要素
 */
function DayCell({ day, onPress }: { day: CalendarDay; onPress: () => void }) {
  const worn = day.records.length > 0;
  const wornItems = day.records[day.records.length - 1]?.items;
  const items = useMemo(
    () => (wornItems ?? []).map((item) => ({ id: item.item_id, image_url: item.image_url })),
    [wornItems],
  );
  const names = (wornItems ?? []).map((item) => item.item_name).join('、');
  const label = `${day.isToday ? '今日、' : ''}${formatJapaneseDate(day.date, { weekday: true })}${worn ? `、${names}` : '、記録なし'}`;

  return (
    <Pressable
      onPress={onPress}
      disabled={!worn}
      accessibilityRole={worn ? 'button' : undefined}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.day, day.isToday && styles.today, pressed && styles.pressed]}
    >
      <AppText
        size="md"
        weight="bold"
        align="center"
        color={day.inMonth ? weekdayColor(day.weekday) : colors.calendarOutside}
      >
        {day.day}
      </AppText>
      {worn && <ItemCollage items={items} max={2} style={[styles.collage, !day.inMonth && styles.outside]} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loading: {
    marginBottom: spacing.sm,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  calendar: {
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surfaceBright,
  },
  week: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    paddingVertical: spacing.xs,
  },
  day: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    gap: spacing.xxs,
    paddingVertical: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderRightWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.borderSoft,
  },
  today: {
    borderWidth: 2,
    borderRadius: radius.sm,
    borderColor: colors.primary,
  },
  pressed: {
    opacity: 0.7,
  },
  collage: {
    width: 36,
    height: 32,
    borderRadius: radius.sm / 2,
  },
  outside: {
    opacity: 0.5,
  },
});
