/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useMemo } from 'react';
import { StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '@/shared/theme';

import { Photo } from './Photo';

type ItemCollageProps = {
  /** アイテム（画像は image か、API の署名付き URL の image_url） */
  items: readonly { id: string | number; image?: ImageSourcePropType; image_url?: string | null }[];
  /** 表示するアイテムの数（多い場合は先頭から） */
  max?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * コーデのアイテムを並べた写真（2 列）のコンポーネントです。
 * 読み上げは親で行います。
 *
 * @param props - アイテム・最大の枚数
 * @returns 描画する要素
 */
export function ItemCollage({ items, max = 4, style }: ItemCollageProps) {
  const shown = items.slice(0, max);
  // 1 点は全面、2 点は左右に並べ、3 点以上は 2×2 に並べる
  const cellStyle = shown.length <= 1 ? styles.full : shown.length === 2 ? styles.half : styles.cell;

  return (
    <View style={[styles.collage, style]} accessible={false} importantForAccessibility="no-hide-descendants">
      {shown.length === 0 ? (
        <Photo style={styles.full} />
      ) : (
        shown.map((item) => <CollagePhoto key={item.id} item={item} style={cellStyle} />)
      )}
    </View>
  );
}

/**
 * コラージュの 1 枚のコンポーネントです。
 * URL が同じなら同じ画像の指定を渡し、読み込めなかったときの表示を保ちます。
 *
 * @param props - アイテム・枠の見た目
 * @returns 描画する要素
 */
function CollagePhoto({ item, style }: { item: ItemCollageProps['items'][number]; style: StyleProp<ViewStyle> }) {
  const { image, image_url: url } = item;
  const source = useMemo<ImageSourcePropType | undefined>(
    () => image ?? (url ? { uri: url } : undefined),
    [image, url],
  );
  return <Photo source={source} fit="contain" style={style} />;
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
