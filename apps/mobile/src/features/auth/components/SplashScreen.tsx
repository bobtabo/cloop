import { Pressable, StyleSheet, View } from 'react-native';

import { mockImages } from '@/mocks/images';
import { Photo } from '@/shared/components';
import { colors } from '@/shared/theme';

import { useSplash } from '../hooks/useSplash';

/** 起動画面。一定時間たつとログイン画面に進む（ロゴをタップすれば待たずに進む）。 */
export function SplashScreen() {
  const splash = useSplash();

  return (
    <View style={styles.container}>
      <Pressable
        onPress={splash.start}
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
