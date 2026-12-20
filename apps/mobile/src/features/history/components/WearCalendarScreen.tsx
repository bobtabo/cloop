import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, IconButton, Screen, ScreenHeader } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useWearCalendar, type CalendarDay } from '../hooks/useWearCalendar';
import { formatDate, formatMonth, weekdayLabels } from '../types/date';
import { OutfitCollage } from './OutfitCollage';

/** 曜日の文字色（日曜は赤、土曜は青） */
const weekdayColor = (weekday: number) =>
  weekday === 0 ? colors.sunday : weekday === 6 ? colors.saturday : colors.text;

/** 着用履歴カレンダー。月単位で、日付ごとの着用アイテムを表示する（#3 §5.2）。 */
export function WearCalendarScreen() {
  const calendar = useWearCalendar();

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        title="着用履歴（カレンダー）"
        onBack={calendar.back}
        right={<IconButton icon="chart" label="着用実績の分析" onPress={calendar.openAnalysis} />}
      />
      <View style={styles.monthBar}>
        <IconButton icon="back" label="前の月" onPress={calendar.prevMonth} />
        <AppText size="xl" weight="extrabold" accessibilityRole="header" accessibilityLiveRegion="polite">
          {formatMonth(calendar.month)}
        </AppText>
        <IconButton icon="right" label="次の月" onPress={calendar.nextMonth} />
      </View>
      <View style={styles.calendar}>
        <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {weekdayLabels.map((label, index) => (
            <AppText key={label} size="md" weight="bold" align="center" color={weekdayColor(index)} style={styles.weekday}>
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

function DayCell({ day, onPress }: { day: CalendarDay; onPress: () => void }) {
  const worn = day.records.length > 0;
  const items = day.records[day.records.length - 1]?.items ?? [];
  const label = `${formatDate(day.date)}${worn ? `、${items.map((item) => item.name).join('、')}` : '、記録なし'}`;

  return (
    <Pressable
      onPress={onPress}
      disabled={!worn}
      accessibilityRole={worn ? 'button' : undefined}
      accessibilityLabel={label}
      accessibilityState={day.isToday ? { selected: true } : undefined}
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
      {worn && <OutfitCollage items={items} max={2} style={[styles.collage, !day.inMonth && styles.outside]} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
