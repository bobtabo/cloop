import { StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { ProviderIcon, type AuthProvider } from '@/features/auth';
import { AppText, Photo } from '@/shared/components';
import { colors, radius, shadow } from '@/shared/theme';

type ProfileHeaderProps = {
  avatar: ImageSourcePropType;
  loggedInWith: AuthProvider | null;
};

/** アバターとログイン状態。 */
export function ProfileHeader({ avatar, loggedInWith }: ProfileHeaderProps) {
  return (
    <View style={styles.header}>
      <View>
        <Photo source={avatar} alt="プロフィール画像" style={styles.avatar} />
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
