/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { type ComponentProps, useMemo } from 'react';

import { AppText, Icon, Photo, PillButton, Screen } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { usePhotoConfirm } from '../hooks/usePhotoConfirm';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';
import { StepHeading } from './StepHeading';

/**
 * 撮影・選択した画像の確認画面のコンポーネントです。
 * 複数の画像は、サムネイルで切り替えます。
 *
 * @returns 描画する要素
 */
export function PhotoConfirmScreen() {
  return (
    <RequirePhoto>
      <PhotoConfirmContent />
    </RequirePhoto>
  );
}

/**
 * 画像の確認画面の中身のコンポーネントです。
 *
 * @returns 描画する要素
 */
function PhotoConfirmContent() {
  const confirm = usePhotoConfirm();
  const total = confirm.photos.length;

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={confirm.back} />
      <StepHeading title={confirm.title} />
      <PhotoView uri={confirm.active?.uri} alt="確認中の画像" fit="contain" style={styles.photo} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>
        {confirm.photos.map((photo, index) => {
          const active = photo.id === confirm.active?.id;
          return (
            <View key={photo.id}>
              <Pressable
                onPress={() => confirm.select(photo.id)}
                accessibilityRole="button"
                accessibilityLabel={`画像（${index + 1}/${total}）`}
                accessibilityState={{ selected: active }}
                style={[styles.thumbnailFrame, active && styles.thumbnailActive]}
              >
                <PhotoView uri={photo.uri} style={styles.thumbnail} />
              </Pressable>
              {confirm.canRemove && (
                <Pressable
                  onPress={() => confirm.remove(photo.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`画像（${index + 1}/${total}）を削除`}
                  // 見た目は 20pt の丸、押せる範囲は 44pt 四方にする
                  hitSlop={12}
                  style={styles.remove}
                >
                  <Icon name="close" size={12} color={colors.textOnPrimary} strokeWidth={3} />
                </Pressable>
              )}
            </View>
          );
        })}
        {confirm.canAdd && (
          <Pressable
            onPress={confirm.add}
            accessibilityRole="button"
            accessibilityLabel="画像を追加"
            style={({ pressed }) => [styles.add, pressed && styles.pressed]}
          >
            <Icon name="plus" size={22} />
          </Pressable>
        )}
      </ScrollView>
      {confirm.notice && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.notice}>
          {confirm.notice}
        </AppText>
      )}
      <View style={styles.actions}>
        <PillButton label={confirm.analyzeLabel} variant="primary" size="lg" onPress={confirm.analyze} />
        <PillButton
          label={confirm.retakeLabel}
          icon={confirm.fromCamera ? 'refresh' : undefined}
          size="lg"
          onPress={confirm.retake}
        />
      </View>
    </Screen>
  );
}

/**
 * 端末の画像のコンポーネントです（URI が同じなら、同じ source を渡して読み直さない）。
 *
 * @param props - 画像の URI と Photo の props
 * @returns 描画する要素
 */
function PhotoView({ uri, ...props }: { uri: string | undefined } & Omit<ComponentProps<typeof Photo>, 'source'>) {
  const source = useMemo(() => (uri ? { uri } : undefined), [uri]);
  return <Photo source={source} {...props} />;
}

const THUMBNAIL = 52;
/** 削除ボタンをサムネイルの角に重ねるためのはみ出し */
const REMOVE_OFFSET = 6;

const styles = StyleSheet.create({
  notice: {
    marginTop: spacing.md,
  },
  photo: {
    aspectRatio: 1.25,
    borderRadius: radius.lg,
  },
  thumbnails: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.md + REMOVE_OFFSET,
    paddingRight: REMOVE_OFFSET,
  },
  thumbnailFrame: {
    borderRadius: radius.sm + 2,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  thumbnailActive: {
    borderColor: colors.primary,
  },
  thumbnail: {
    width: THUMBNAIL,
    height: THUMBNAIL,
  },
  remove: {
    position: 'absolute',
    top: -REMOVE_OFFSET,
    right: -REMOVE_OFFSET,
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  add: {
    width: THUMBNAIL,
    height: THUMBNAIL,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
  },
  pressed: {
    opacity: 0.8,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});
