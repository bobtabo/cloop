import { Pressable, StyleSheet, View } from 'react-native';

import type { Outfit } from '@/features/outfit/types';
import { Photo, SectionHeading } from '@/shared/components';
import { radius } from '@/shared/theme';

type RecommendationsProps = {
  outfits: Outfit[];
  onSelect: (index: number) => void;
};

/** おすすめのコーディネート（3 件のサムネイル）。 */
export function Recommendations({ outfits, onSelect }: RecommendationsProps) {
  return (
    <View>
      <SectionHeading title="おすすめのコーディネート" action={{ label: 'すべて見る', onPress: () => onSelect(0) }} />
      <View style={styles.grid}>
        {outfits.map((outfit, index) => (
          <Pressable
            key={outfit.id}
            onPress={() => onSelect(index)}
            accessibilityRole="button"
            accessibilityLabel={`おすすめのコーディネート ${index + 1}`}
            style={styles.tile}
          >
            <Photo source={outfit.thumbnail} style={styles.photo} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    gap: 7,
  },
  tile: {
    flex: 1,
  },
  photo: {
    aspectRatio: 1,
    borderRadius: radius.lg,
  },
});
