import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Dialog,
  DialogMessage,
  Dots,
  Icon,
  IconButton,
  Photo,
  PillButton,
  Screen,
  Tag,
  Toolbar,
} from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import { useOutfitSuggestion } from '../hooks/useOutfitSuggestion';

type OutfitScreenProps = {
  initialIndex?: number;
  baseItemId?: string;
};

/** コーディネート提案画面。 */
export function OutfitScreen({ initialIndex, baseItemId }: OutfitScreenProps) {
  const suggestion = useOutfitSuggestion(initialIndex, baseItemId);
  const { itemBased } = suggestion;

  return (
    <Screen edges={['top', 'bottom']}>
      <Toolbar
        onBack={suggestion.back}
        right={<IconButton icon="more" label="コーディネートのメニュー" onPress={suggestion.openMenu} />}
      />
      <View style={styles.layout}>
        {itemBased ? (
          <View style={[styles.visual, styles.pair]}>
            <Photo source={itemBased.base.image} alt={itemBased.base.name} style={styles.pairPhoto} />
            {itemBased.companion && (
              <Photo source={itemBased.companion.image} alt={itemBased.companion.name} style={styles.pairPhoto} />
            )}
          </View>
        ) : (
          <Photo source={suggestion.outfit.image} alt="おすすめのコーディネート" fit="contain" style={styles.visual} />
        )}
        <View style={styles.text}>
          <View style={styles.heading}>
            <Icon name="bot" size={28} />
            <AppText size="xl" weight="extrabold" accessibilityRole="header">
              AIのおすすめ
            </AppText>
          </View>
          <AppText size="md" weight="semibold" style={styles.description}>
            {suggestion.description}
          </AppText>
          <View style={styles.tags}>
            {suggestion.tags.map((tag) => (
              <Tag key={tag} label={tag} />
            ))}
          </View>
        </View>
      </View>
      <Dots total={suggestion.total} active={suggestion.index} onSelect={suggestion.select} label="コーディネート" />
      <View style={styles.feedback}>
        <IconButton
          icon="like"
          label="このコーデが好き"
          size={29}
          selected={suggestion.feedback === 'like'}
          onPress={suggestion.like}
        />
        <IconButton
          icon="like"
          label="このコーデが好みではない"
          size={29}
          flipped
          color={colors.textMuted}
          selected={suggestion.feedback === 'dislike'}
          onPress={suggestion.dislike}
        />
      </View>
      <PillButton label="別のコーデを提案" icon="refresh" size="lg" onPress={suggestion.suggestAnother} />

      <Dialog
        visible={suggestion.menuOpen}
        title="コーディネート"
        onClose={suggestion.closeMenu}
        submit={{ label: '着用履歴に追加', onPress: suggestion.recordWorn }}
      >
        <DialogMessage>今日着用したコーデを履歴に追加します。</DialogMessage>
      </Dialog>
    </Screen>
  );
}

const styles = StyleSheet.create({
  layout: {
    flexDirection: 'row',
    gap: 7,
  },
  visual: {
    flex: 1.11,
    minHeight: 300,
    borderRadius: radius.xl,
    backgroundColor: colors.photoBackground,
  },
  pair: {
    overflow: 'hidden',
  },
  pairPhoto: {
    flex: 1,
  },
  text: {
    flex: 1,
    minHeight: 300,
    paddingVertical: spacing.lg,
    paddingHorizontal: 10,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  description: {
    marginTop: spacing.lg,
    lineHeight: 26,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: spacing.lg,
  },
  feedback: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 37,
    marginBottom: spacing.xl,
  },
});
