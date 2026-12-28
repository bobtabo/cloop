/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling } from '@cloop/shared';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText, fieldStyles, Icon } from '@/shared/components';
import { colors, fontFamily, fontSize, radius, spacing } from '@/shared/theme';

import { type EvaluationForm, MEMO_MAX_LENGTH, satisfactions, wearFeelings } from '../types';
import { FeelingIcon } from './WearIcons';

type EvaluationFieldsProps = {
  value: EvaluationForm;
  onChange: (next: EvaluationForm) => void;
  /** メモの誤り（なければ null） */
  memoError?: string | null;
  disabled?: boolean;
};

/**
 * 着用時の評価（暑さ／寒さ・満足度・メモ）の入力欄のコンポーネントです。
 * どれも任意で、同じものをもう一度押すと外します。
 *
 * @param props - 評価の入力・変えたときの処理・メモの誤り・押せないか
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function EvaluationFields({ value, onChange, memoError, disabled }: EvaluationFieldsProps) {
  return (
    <View>
      <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
        暑さ／寒さ
      </AppText>
      <View style={styles.feelings} accessibilityRole="radiogroup" accessibilityLabel="暑さ／寒さに対する評価">
        {wearFeelings.map((feeling) => {
          const selected = value.feeling === feeling;
          return (
            <Pressable
              key={feeling}
              onPress={() => onChange({ ...value, feeling: selected ? null : feeling })}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              accessibilityLabel={Feeling.label(feeling)}
              style={[styles.feeling, selected && styles.selected]}
            >
              <FeelingIcon feeling={feeling} size={26} />
              <AppText size="xs" weight={selected ? 'bold' : 'regular'} align="center">
                {Feeling.label(feeling)}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
        満足度
      </AppText>
      <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel="満足度">
        {satisfactions.map((star) => {
          const filled = value.satisfaction !== null && star <= value.satisfaction;
          return (
            <Pressable
              key={star}
              onPress={() => onChange({ ...value, satisfaction: value.satisfaction === star ? null : star })}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ checked: value.satisfaction === star, disabled }}
              accessibilityLabel={`星${star}`}
              hitSlop={4}
              style={styles.star}
            >
              <Icon
                name="star"
                size={32}
                color={filled ? colors.star : colors.starEmpty}
                fill={filled ? colors.star : undefined}
              />
            </Pressable>
          );
        })}
      </View>

      <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
        メモ（任意）
      </AppText>
      <TextInput
        value={value.memo}
        onChangeText={(memo) => onChange({ ...value, memo })}
        editable={!disabled}
        placeholder="気づいたことをメモ…"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="メモ"
        multiline
        maxLength={MEMO_MAX_LENGTH}
        textAlignVertical="top"
        style={[fieldStyles.control, styles.memo]}
      />
      {memoError && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.error}>
          {memoError}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  feelings: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  feeling: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xxs,
    minHeight: 72,
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
  },
  selected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  stars: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  star: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memo: {
    minHeight: 96,
    paddingVertical: spacing.sm,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.lg,
    color: colors.text,
  },
  error: {
    marginTop: spacing.xs,
  },
});
