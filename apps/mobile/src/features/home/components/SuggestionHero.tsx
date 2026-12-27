/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { AppText, Gradient, Icon, Photo } from '@/shared/components';
import { colors, radius } from '@/shared/theme';

type SuggestionHeroProps = {
  image: ImageSourcePropType;
  onPress: () => void;
};

/**
 * 「コーディネートを提案」の大きなバナーのコンポーネントです。
 *
 * @param props - 画像・押したときの処理
 * @returns 描画する要素
 */
export function SuggestionHero({ image, onPress }: SuggestionHeroProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="コーディネートを提案"
      style={styles.hero}
    >
      <Photo source={image} alt="アイボリーのニットとネイビーのジャケット" style={styles.photo} />
      <Gradient
        from={{ x: 0, y: 0.5 }}
        to={{ x: 1, y: 0.5 }}
        stops={[
          { offset: 0, color: colors.hero },
          { offset: 0.34, color: colors.hero },
          { offset: 0.49, color: colors.hero, opacity: 0.61 },
          { offset: 0.72, color: colors.hero, opacity: 0 },
        ]}
      />
      <View style={styles.copy}>
        <Icon name="sparkle" size={23} color={colors.sparkle} />
        <AppText size="xxl" weight="extrabold" color={colors.textOnPrimary} style={styles.title}>
          {'コーディネート\nを提案'}
        </AppText>
        <View style={styles.arrow}>
          <Icon name="arrow" size={20} color={colors.textOnPrimary} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: {
    minHeight: 156,
    aspectRatio: 2.19,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    backgroundColor: colors.hero,
  },
  photo: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    left: '34%',
  },
  copy: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 6,
    paddingVertical: 15,
    paddingHorizontal: 19,
  },
  title: {
    lineHeight: 29,
  },
  arrow: {
    width: 33,
    height: 33,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.textOnPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
  },
});
