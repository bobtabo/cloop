import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Photo } from '@/shared/components';
import { colors, radius } from '@/shared/theme';

import type { WornItem } from '../types';

type OutfitCollageProps = {
  items: WornItem[];
  /** 表示するアイテムの数（多い場合は先頭から） */
  max?: number;
  style?: StyleProp<ViewStyle>;
};

/** 着用したアイテムを並べたサムネイル（2 列）。読み上げは親で行う。 */
export function OutfitCollage({ items, max = 4, style }: OutfitCollageProps) {
  const shown = items.slice(0, max);
  // 1 点は全面、2 点は左右に並べ、3 点以上は 2×2 に並べる
  const cellStyle = shown.length <= 1 ? styles.full : shown.length === 2 ? styles.half : styles.cell;

  return (
    <View style={[styles.collage, style]} accessible={false} importantForAccessibility="no-hide-descendants">
      {shown.length === 0 ? (
        <Photo style={styles.full} />
      ) : (
        shown.map((item) => (
          <Photo key={item.id} source={item.image} fit="contain" style={cellStyle} />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  collage: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    overflow: 'hidden',
    borderRadius: radius.md,
    backgroundColor: colors.photoBackground,
  },
  full: {
    width: '100%',
    height: '100%',
  },
  half: {
    width: '50%',
    height: '100%',
  },
  cell: {
    width: '50%',
    height: '50%',
  },
});
