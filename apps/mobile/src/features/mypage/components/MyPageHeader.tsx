/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { ProviderIcon, type AuthProvider } from '@/features/auth';
import { AppText, Photo } from '@/shared/components';
import { colors, radius, shadow } from '@/shared/theme';

type MyPageHeaderProps = {
  avatar: ImageSourcePropType;
  loggedInWith: AuthProvider | null;
};

/**
 * アバターとログイン状態のコンポーネントです。
 *
 * @param props - アバター・ログインに使ったプロバイダー
 * @returns 描画する要素
 */
export function MyPageHeader({ avatar, loggedInWith }: MyPageHeaderProps) {
  return (
    <View style={styles.header}>
      <View>
        <View style={styles.avatarShadow}>
          <Photo source={avatar} alt="プロフィール画像" style={styles.avatar} />
        </View>
        {loggedInWith && (
          <View style={styles.brand}>
            <ProviderIcon provider={loggedInWith} size={22} />
          </View>
        )}
      </View>
      <AppText size="xl" weight="bold" accessibilityRole="header" style={styles.status}>
        {loggedInWith ? `${loggedInWith}でログイン中` : 'ゲスト'}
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
