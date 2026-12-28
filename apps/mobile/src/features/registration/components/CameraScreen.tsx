/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { CameraView } from 'expo-camera';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, IconButton, PillButton } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useCamera } from '../hooks/useCamera';

/**
 * カメラの画面のコンポーネントです（撮影・フラッシュ・カメラの切り替え・画像の選択への切り替え）。
 *
 * @param props - 画像の確認から、画像を追加するために開いたか
 * @returns 描画する要素
 */
export function CameraScreen({ adding = false }: { adding?: boolean }) {
  const { setCameraView, ...camera } = useCamera(adding);
  const granted = camera.permission?.granted === true;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton icon="back" label="戻る" color={colors.cameraGuide} onPress={camera.back} />
        {granted && (
          <View style={styles.topActions}>
            <IconButton
              icon={camera.flash ? 'flash' : 'flashOff'}
              label={camera.flash ? 'フラッシュをオフにする' : 'フラッシュをオンにする'}
              selected={camera.flash}
              color={colors.cameraGuide}
              onPress={camera.toggleFlash}
            />
            <IconButton
              icon="flipCamera"
              label="カメラを切り替え"
              color={colors.cameraGuide}
              onPress={camera.toggleFacing}
            />
          </View>
        )}
      </View>
      <View style={styles.viewfinder}>
        {granted ? (
          <>
            {camera.focused && (
              <CameraView
                ref={setCameraView}
                style={styles.preview}
                facing={camera.facing}
                flash={camera.flash ? 'on' : 'off'}
                onCameraReady={camera.onReady}
                accessible
                accessibilityLabel="カメラのプレビュー"
              />
            )}
            {/* 撮影範囲の目安（四隅のガイド） */}
            <View style={[styles.corner, styles.topLeft]} pointerEvents="none" />
            <View style={[styles.corner, styles.topRight]} pointerEvents="none" />
            <View style={[styles.corner, styles.bottomLeft]} pointerEvents="none" />
            <View style={[styles.corner, styles.bottomRight]} pointerEvents="none" />
          </>
        ) : (
          camera.permission && <PermissionRequest camera={camera} />
        )}
      </View>
      <View style={styles.bottomBar}>
        <IconButton
          icon="image"
          label="アルバムから選択"
          size={30}
          color={colors.cameraGuide}
          onPress={() => void camera.openAlbum()}
        />
        <Pressable
          onPress={() => void camera.shoot()}
          disabled={!granted || !camera.ready}
          accessibilityRole="button"
          accessibilityLabel="撮影する"
          accessibilityState={{ disabled: !granted || !camera.ready }}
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

/**
 * カメラの許可を求める表示のコンポーネントです。
 * もう尋ねられないときは、設定を開けるようにします。
 *
 * @param props - カメラの画面の状態と操作
 * @returns 描画する要素
 */
function PermissionRequest({ camera }: { camera: Omit<ReturnType<typeof useCamera>, 'setCameraView'> }) {
  const canAsk = camera.permission?.canAskAgain !== false;
  return (
    <View style={styles.permission}>
      <AppText size="md" weight="bold" color={colors.cameraGuide} align="center">
        {canAsk
          ? '服を撮影するには、カメラの使用を許可してください。'
          : 'カメラの使用が許可されていません。設定で、カメラの使用を許可してください。'}
      </AppText>
      <PillButton
        label={canAsk ? 'カメラを許可する' : '設定を開く'}
        variant="primary"
        onPress={() => void (canAsk ? camera.requestPermission() : Linking.openSettings())}
      />
    </View>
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
  },
  permission: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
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
