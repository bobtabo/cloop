/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider } from '@cloop/shared';

import { router } from 'expo-router';

import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import Svg, { Path } from 'react-native-svg';

import { mockImages } from '@/mocks/images';
import { AppText, Photo, Screen } from '@/shared/components';
import { useOnline } from '@/shared/hooks/useOnline';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import { useLogin } from '../hooks/useLogin';
import { PolicyLinks } from './PolicyLinks';
import { ProviderIcon } from './ProviderIcon';

/**
 * ログイン画面のコンポーネントです。
 *
 * @returns 描画する要素
 */
export function LoginScreen() {
  const { providers, isAvailable, pending, error, loginWith } = useLogin();
  const online = useOnline();

  return (
    <Screen edges={['top']} background={<Wave />} contentStyle={styles.content}>
      <Pressable
        onPress={() => router.replace('/')}
        accessibilityRole="link"
        accessibilityLabel="Cloopの起動画面"
        style={styles.logo}
      >
        <Photo source={mockImages.logo} alt="Cloop" fit="contain" transparent style={styles.logoImage} />
        <AppText size="xl" weight="semibold" color={colors.textMuted} align="center" style={styles.tagline}>
          smart digital closet
        </AppText>
      </Pressable>
      <Photo
        source={mockImages.loginClothes}
        alt="ニット、デニム、白いスニーカー"
        fit="contain"
        transparent
        style={styles.hero}
      />
      <AppText weight="extrabold" align="center" accessibilityRole="header" style={styles.title}>
        ログイン
      </AppText>
      <AppText size="md" weight="semibold" align="center">
        {'ご利用のアカウントで\nログインしてください。'}
      </AppText>
      <View style={styles.providers}>
        {providers.map((provider) => (
          <ProviderButton
            key={provider}
            provider={provider}
            // 設定されていないプロバイダー・オフライン・ほかのプロバイダーで進んでいるあいだは押せない
            disabled={!isAvailable(provider) || !online || pending !== null}
            busy={pending === provider}
            onPress={() => void loginWith(provider)}
          />
        ))}
      </View>
      {error && (
        <AppText
          size="sm"
          weight="bold"
          color={colors.danger}
          align="center"
          accessibilityRole="alert"
          style={styles.error}
        >
          {error}
        </AppText>
      )}
      <PolicyLinks />
    </Screen>
  );
}

/**
 * ソーシャルログインのボタンのコンポーネントです。
 *
 * @param props - プロバイダー・押したときの処理
 * @returns 描画する要素
 */
type ProviderButtonProps = {
  provider: Provider;
  disabled: boolean;
  busy: boolean;
  onPress: () => void;
};

/**
 * プロバイダーでログインするボタンのコンポーネントです。
 *
 * @param props - プロバイダー・押せないか・処理中か・押したときの処理
 * @returns 描画する要素
 */
function ProviderButton({ provider, disabled, busy, onPress }: ProviderButtonProps) {
  const unavailable = disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={unavailable}
      accessibilityRole="button"
      accessibilityLabel={`${Provider.label(provider)}でログイン`}
      accessibilityState={{ disabled: unavailable, busy }}
      style={({ pressed }) => [styles.providerButton, (pressed || unavailable) && styles.pressed]}
    >
      <View style={styles.providerIcon}>
        <ProviderIcon provider={provider} />
      </View>
      <AppText size="md" weight="extrabold" align="center" style={styles.providerLabel}>
        {`${Provider.label(provider)}でログイン`}
      </AppText>
      <View style={styles.providerIcon}>{busy && <ActivityIndicator color={colors.text} />}</View>
    </Pressable>
  );
}

/**
 * 画面下部の波の装飾のコンポーネントです。
 *
 * @returns 描画する要素
 */
function Wave() {
  return (
    <View style={styles.wave} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 400 60" preserveAspectRatio="none">
        <Path d="M0 20 Q100 0 200 14 T400 8 V60 H0 Z" fill={colors.waveBack} />
        <Path d="M0 36 Q120 18 230 30 T400 24 V60 H0 Z" fill={colors.waveFront} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    paddingBottom: 72,
  },
  logo: {
    width: '70%',
    maxWidth: 260,
    marginTop: spacing.md,
    marginBottom: 6,
  },
  logoImage: {
    width: '100%',
    aspectRatio: 2.76,
  },
  tagline: {
    letterSpacing: 0.8,
  },
  hero: {
    width: '100%',
    maxWidth: 365,
    aspectRatio: 2.06,
  },
  title: {
    fontSize: 32,
    lineHeight: 44,
    letterSpacing: 2.4,
    marginBottom: spacing.xs,
  },
  providers: {
    width: '100%',
    maxWidth: 335,
    gap: 6,
    marginTop: 14,
    marginBottom: spacing.sm,
  },
  providerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
    ...shadow.card,
  },
  pressed: {
    opacity: 0.6,
  },
  error: {
    marginBottom: spacing.sm,
  },
  providerIcon: {
    width: 44,
    alignItems: 'flex-start',
  },
  providerLabel: {
    flex: 1,
  },
  wave: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 60,
  },
});
