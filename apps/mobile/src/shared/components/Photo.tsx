/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useState } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';

import { colors, spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type PhotoProps = {
  /**
   * 画像。
   * 未指定（未登録のアイテム等）なら「画像なし」を表示する
   */
  source?: ImageSourcePropType;
  /**
   * 読み上げ用の説明。
   * 装飾目的の画像なら省略する
   */
  alt?: string;
  fit?: 'cover' | 'contain';
  /**
   * 拡大表示（アイテム詳細の部分写真）。
   * scale と、拡大の中心（0〜1）
   */
  zoom?: { scale: number; originX: number; originY: number };
  style?: StyleProp<ViewStyle>;
  /** 背景を透明にする（ロゴ等） */
  transparent?: boolean;
};

/**
 * 写真の枠のコンポーネントです。
 * 読み込めない場合は「画像なし」を表示します。
 *
 * @param props - 画像・代替テキスト・収め方・拡大率・背景を透明にするか
 * @returns 描画する要素
 */
export function Photo({ source, alt, fit = 'cover', zoom, style, transparent }: PhotoProps) {
  // 読み込みに失敗した画像を覚えておき、別の画像に変わったら改めて表示を試みる
  const [failedSource, setFailedSource] = useState<ImageSourcePropType>();
  const showImage = source !== undefined && failedSource !== source;

  return (
    <View
      style={[styles.frame, transparent && styles.transparent, style]}
      accessible={Boolean(alt)}
      accessibilityRole={alt ? 'image' : undefined}
      accessibilityLabel={alt}
    >
      {showImage ? (
        <Image
          source={source}
          resizeMode={zoom ? 'cover' : fit}
          onError={() => setFailedSource(source)}
          style={[
            StyleSheet.absoluteFill,
            styles.image,
            zoom && {
              transform: [{ scale: zoom.scale }],
              transformOrigin: [`${zoom.originX * 100}%`, `${zoom.originY * 100}%`, 0],
            },
          ]}
        />
      ) : (
        <View style={styles.fallback}>
          <Icon name="shirt" color={colors.textMuted} />
          <AppText size="sm" color={colors.textMuted}>
            画像なし
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: colors.photoBackground,
  },
  transparent: {
    backgroundColor: 'transparent',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallback: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
});
