/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, Screen, type IconName } from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import { useMethodSelect } from '../hooks/useMethodSelect';
import { RegistrationHeader } from './RegistrationHeader';
import { StepHeading } from './StepHeading';

/**
 * 登録方法の選択画面（カメラで撮影／画像を選択）のコンポーネントです。
 *
 * @returns 描画する要素
 */
export function MethodScreen() {
  const method = useMethodSelect();

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={method.back} />
      <StepHeading title="登録方法を選択" description="アイテムの登録方法を選んでください。" />
      <View style={styles.options}>
        <MethodOption
          icon="camera"
          title="カメラで撮影"
          description={'全身のコーディネートを\n撮影します'}
          tone="blue"
          onPress={method.openCamera}
        />
        <MethodOption
          icon="image"
          title="画像を選択"
          description={'アルバムから\n画像を選びます'}
          tone="green"
          onPress={() => void method.openAlbum()}
        />
      </View>
      {/* 顔・背景を外部 AI に送る量を減らすため、服だけを写すよう案内する（#50） */}
      <View style={styles.tip}>
        <Icon name="sparkle" size={18} color={colors.primary} />
        <AppText size="sm" color={colors.textMuted} style={styles.tipText}>
          服だけが写った写真がおすすめです。顔や背景は、できるだけ写さないでください。
        </AppText>
      </View>
      {method.notice && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.notice}>
          {method.notice}
        </AppText>
      )}
    </Screen>
  );
}

type MethodOptionProps = {
  icon: IconName;
  title: string;
  description: string;
  tone: 'blue' | 'green';
  onPress: () => void;
};

/**
 * 登録方法の選択肢のコンポーネントです。
 *
 * @param props - アイコン・見出し・説明・色合い・押したときの処理
 * @returns 描画する要素
 */
function MethodOption({ icon, title, description, tone, onPress }: MethodOptionProps) {
  const blue = tone === 'blue';
  const accent = blue ? colors.primary : colors.green;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}。${description.replace('\n', '')}`}
      style={({ pressed }) => [styles.option, blue ? styles.blue : styles.green, pressed && styles.pressed]}
    >
      <Icon name={icon} size={36} color={accent} strokeWidth={1.6} />
      <View style={styles.text}>
        <AppText size="xl" weight="extrabold">
          {title}
        </AppText>
        <AppText size="sm" color={colors.textMuted}>
          {description}
        </AppText>
      </View>
      <Icon name="right" size={20} color={accent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  options: {
    gap: spacing.md,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.lg,
    marginHorizontal: spacing.xs,
  },
  tipText: {
    flex: 1,
  },
  notice: {
    marginTop: spacing.md,
    marginHorizontal: spacing.xs,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    minHeight: 104,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    ...shadow.card,
  },
  blue: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primarySoftBorder,
  },
  green: {
    backgroundColor: colors.greenSoft,
    borderColor: colors.greenSoftBorder,
  },
  pressed: {
    opacity: 0.8,
  },
  text: {
    flex: 1,
    gap: spacing.xxs,
  },
});
