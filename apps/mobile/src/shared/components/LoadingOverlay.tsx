/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ActivityIndicator, Modal, StyleSheet, View } from 'react-native';

import { colors, radius, shadow, spacing } from '@/shared/theme';

import { AppText } from './AppText';

type LoadingOverlayProps = {
  visible: boolean;
  /** 処理中の内容（例: 商品情報を検索中…） */
  message: string;
  /** 補足（例: 検索先） */
  description?: string;
};

/**
 * 処理中の表示のコンポーネントです。
 * 画面全体を覆い、終わるまで操作できないようにします。
 *
 * @param props - 開いているか・文言・説明
 * @returns 描画する要素
 */
export function LoadingOverlay({ visible, message, description }: LoadingOverlayProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => undefined}>
      <View style={styles.backdrop}>
        <View
          style={styles.card}
          accessibilityViewIsModal
          accessible
          accessibilityLabel={description ? `${message} ${description}` : message}
          accessibilityLiveRegion="polite"
        >
          <ActivityIndicator size="large" color={colors.primary} />
          <AppText size="md" weight="bold" align="center">
            {message}
          </AppText>
          {description && (
            <AppText size="xs" align="center" color={colors.textMuted}>
              {description}
            </AppText>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backdrop,
    padding: spacing.md,
  },
  card: {
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 220,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    ...shadow.overlay,
  },
});
