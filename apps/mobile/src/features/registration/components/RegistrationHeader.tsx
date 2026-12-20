import { StyleSheet, View } from 'react-native';

import { AppText, IconButton } from '@/shared/components';
import { spacing } from '@/shared/theme';

type RegistrationHeaderProps = {
  onBack: () => void;
};

/** アイテム登録の各画面のヘッダー（戻る・画面名）。 */
export function RegistrationHeader({ onBack }: RegistrationHeaderProps) {
  return (
    <View style={styles.header}>
      <IconButton icon="back" label="戻る" onPress={onBack} />
      <AppText size="lg" weight="bold" align="center" style={styles.title}>
        アイテム登録
      </AppText>
      {/* タイトルを中央に置くため、戻るボタンと同じ幅を空ける */}
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 49,
    marginBottom: spacing.xs,
  },
  title: {
    flex: 1,
  },
  spacer: {
    width: 44,
  },
});
