import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, Photo, PillButton, Screen } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { usePhotoConfirm } from '../hooks/usePhotoConfirm';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';
import { StepHeading } from './StepHeading';

/** 撮影・選択した画像の確認画面。 */
export function PhotoConfirmScreen() {
  return (
    <RequirePhoto>
      <PhotoConfirmContent />
    </RequirePhoto>
  );
}

function PhotoConfirmContent() {
  const confirm = usePhotoConfirm();

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={confirm.back} />
      <StepHeading title={confirm.title} />
      <Photo source={confirm.photo?.image} alt={confirm.photo?.alt} fit="contain" style={styles.photo} />
      <View style={styles.thumbnails}>
        <View style={styles.thumbnailSelected}>
          <Photo source={confirm.photo?.image} style={styles.thumbnail} />
        </View>
        {/* 画像の追加。モックでは撮影・選択の画面に戻る */}
        <Pressable
          onPress={confirm.retake}
          accessibilityRole="button"
          accessibilityLabel="画像を追加"
          style={({ pressed }) => [styles.add, pressed && styles.pressed]}
        >
          <Icon name="plus" size={22} />
        </Pressable>
      </View>
      <View style={styles.actions}>
        <PillButton label="この画像で解析する" variant="primary" size="lg" onPress={confirm.analyze} />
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

const THUMBNAIL = 52;

const styles = StyleSheet.create({
  photo: {
    aspectRatio: 1.25,
    borderRadius: radius.lg,
  },
  thumbnails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  thumbnailSelected: {
    borderRadius: radius.sm + 2,
    borderWidth: 2,
    borderColor: colors.primary,
    overflow: 'hidden',
  },
  thumbnail: {
    width: THUMBNAIL,
    height: THUMBNAIL,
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
