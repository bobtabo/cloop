import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, WarmSurface, type IconName } from '@/shared/components';
import { spacing } from '@/shared/theme';

type Shortcut = {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
};

/** クローゼット・着用履歴へのショートカット。 */
export function Shortcuts({ shortcuts }: { shortcuts: Shortcut[] }) {
  return (
    <View style={styles.row}>
      {shortcuts.map((shortcut) => (
        <Pressable key={shortcut.title} onPress={shortcut.onPress} accessibilityRole="link" style={styles.item}>
          <WarmSurface style={styles.surface}>
            <Icon name={shortcut.icon} size={30} />
            <AppText size="lg" weight="extrabold">
              {shortcut.title}
            </AppText>
            <AppText size="sm" weight="medium">
              {shortcut.description}
            </AppText>
          </WarmSurface>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
    marginVertical: spacing.md,
  },
  item: {
    flex: 1,
  },
  surface: {
    alignItems: 'center',
    gap: spacing.xxs,
    paddingVertical: 9,
    paddingHorizontal: spacing.xs,
  },
});
