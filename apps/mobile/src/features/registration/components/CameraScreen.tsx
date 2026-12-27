/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useCamera } from '../hooks/useCamera';

/**
 * 撮影画面のコンポーネントです。カメラはモックで、ファインダーにはサンプル画像を表示します。
 *
 * @param props - 確認画面からの画像の追加か
 * @returns 描画する要素
 */
export function CameraScreen({ adding = false }: { adding?: boolean }) {
  const camera = useCamera(adding);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton icon="back" label="戻る" color={colors.cameraGuide} onPress={camera.back} />
        <View style={styles.topActions}>
          <IconButton icon="flashOff" label="フラッシュ" color={colors.cameraGuide} onPress={camera.notSupported} />
          <IconButton
            icon="flipCamera"
            label="カメラを切り替え"
            color={colors.cameraGuide}
            onPress={camera.notSupported}
          />
        </View>
      </View>
      <View style={styles.viewfinder} accessible accessibilityLabel="カメラのプレビュー（モック）">
        <Image source={camera.preview.image} resizeMode="contain" style={styles.preview} />
        {/* 撮影範囲の目安（四隅のガイド） */}
        <View style={[styles.corner, styles.topLeft]} />
        <View style={[styles.corner, styles.topRight]} />
        <View style={[styles.corner, styles.bottomLeft]} />
        <View style={[styles.corner, styles.bottomRight]} />
      </View>
      <View style={styles.bottomBar}>
        <IconButton
          icon="image"
          label="アルバムから選択"
          size={30}
          color={colors.cameraGuide}
          onPress={camera.openAlbum}
        />
        <Pressable
          onPress={camera.shoot}
          accessibilityRole="button"
          accessibilityLabel="撮影する"
          style={({ pressed }) => [styles.shutter, pressed && styles.shutterPressed]}
        >
          <View style={styles.shutterInner} />
        </Pressable>
        {/* シャッターを中央に置くため、左のボタンと同じ幅を空ける */}
        <View style={styles.spacer} />
      </View>
    </SafeAreaView>
  );
}

const CORNER = 28;
const CORNER_WIDTH = 2.5;
const CORNER_INSET = spacing.xl;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cameraBackground,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    minHeight: 56,
  },
  topActions: {
    flexDirection: 'row',
  },
  viewfinder: {
    flex: 1,
    backgroundColor: colors.photoBackground,
  },
  preview: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    borderColor: colors.cameraGuide,
  },
  topLeft: {
    top: CORNER_INSET,
    left: CORNER_INSET,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
  },
  topRight: {
    top: CORNER_INSET,
    right: CORNER_INSET,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
  },
  bottomLeft: {
    bottom: CORNER_INSET,
    left: CORNER_INSET,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
  },
  bottomRight: {
    bottom: CORNER_INSET,
    right: CORNER_INSET,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    backgroundColor: colors.cameraBar,
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: radius.full,
    borderWidth: 4,
    borderColor: colors.cameraGuide,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterPressed: {
    opacity: 0.7,
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.cameraGuide,
  },
  spacer: {
    width: 44,
  },
});
