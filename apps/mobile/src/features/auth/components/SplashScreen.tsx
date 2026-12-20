import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { mockImages } from '@/mocks/images';
import { Photo } from '@/shared/components';
import { colors } from '@/shared/theme';

/** 起動画面。ロゴをタップするとログイン画面に進む。 */
export function SplashScreen() {
  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => router.replace('/login')}
        accessibilityRole="button"
        accessibilityLabel="Cloopをはじめる"
        style={styles.link}
      >
        <Photo source={mockImages.mark} alt="Cloop" fit="contain" transparent style={styles.mark} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  link: {
    width: '55%',
  },
  mark: {
    width: '100%',
    aspectRatio: 0.97,
  },
});
