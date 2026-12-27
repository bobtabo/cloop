/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider } from '@cloop/shared';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { ProviderIcon, type AuthProvider } from '@/features/auth';
import { AppText, Icon, Photo } from '@/shared/components';
import { colors, radius, shadow } from '@/shared/theme';

type MyPageHeaderProps = {
  /** プロバイダーのプロフィール画像の URL（無ければ人のアイコンを出す） */
  avatarUrl: string | null;
  loggedInWith: AuthProvider;
};

/**
 * アバターとログイン状態のコンポーネントです。
 *
 * @param props - アバター・ログインに使ったプロバイダー
 * @returns 描画する要素
 */
export function MyPageHeader({ avatarUrl, loggedInWith }: MyPageHeaderProps) {
  // 読み込めなかった画像を描き直しのたびに読み直さないよう、URL が同じなら同じ source を渡す
  const avatar = useMemo(() => (avatarUrl ? { uri: avatarUrl } : null), [avatarUrl]);
  return (
    <View style={styles.header}>
      <View>
        <View style={styles.avatarShadow}>
          {avatar ? (
            <Photo source={avatar} alt="プロフィール画像" style={styles.avatar} />
          ) : (
            <View
              style={[styles.avatar, styles.noAvatar]}
              accessible
              accessibilityRole="image"
              accessibilityLabel="プロフィール画像（未設定）"
            >
              <Icon name="profile" size={48} color={colors.textMuted} />
            </View>
          )}
        </View>
        <View style={styles.brand}>
          <ProviderIcon provider={loggedInWith} size={22} />
        </View>
      </View>
      <AppText size="xl" weight="bold" accessibilityRole="header" style={styles.status}>
        {`${Provider.label(loggedInWith)}でログイン中`}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    marginTop: 3,
    marginBottom: 12,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.inputBackground,
  },
  noAvatar: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceBright,
  },
  /** Photo は角丸で切り抜くため、影は外側に付ける */
  avatarShadow: {
    borderRadius: radius.full,
    ...shadow.card,
  },
  brand: {
    position: 'absolute',
    right: -14,
    bottom: 2,
    width: 33,
    height: 33,
    borderRadius: radius.full,
    backgroundColor: colors.inputBackground,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  status: {
    marginTop: 5,
  },
});
