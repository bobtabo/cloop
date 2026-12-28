/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, shadow, spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { PillButton } from './PillButton';

type DialogProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** 指定すると下部に実行ボタンを表示する */
  submit?: {
    label: string;
    onPress: () => void;
    variant?: 'primary' | 'danger';
    disabled?: boolean;
    busy?: boolean;
    /**
     * サーバーに送る操作。
     * オフラインのあいだは押せないようにする（#41）
     */
    network?: boolean;
  };
};

/**
 * 画面中央のダイアログのコンポーネントです。
 * 背景のタップか「閉じる」で閉じます。
 *
 * @param props - 開いているか・見出し・閉じるときの処理・中身・確定の操作
 * @returns 描画する要素
 */
export function Dialog({ visible, title, onClose, children, submit }: DialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="閉じる" />
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.header}>
            <AppText size="xl" weight="extrabold" accessibilityRole="header">
              {title}
            </AppText>
            <IconButton icon="close" label="閉じる" onPress={onClose} />
          </View>
          {children}
          {submit && (
            <PillButton
              label={submit.label}
              onPress={submit.onPress}
              variant={submit.variant ?? 'primary'}
              icon={submit.variant === 'danger' ? 'trash' : undefined}
              disabled={submit.disabled}
              busy={submit.busy}
              submit={submit.network}
              style={styles.submit}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/**
 * ダイアログ内の説明文のコンポーネントです。
 *
 * @param props - 説明文
 * @returns 描画する要素
 */
export function DialogMessage({ children }: { children: ReactNode }) {
  return (
    <AppText size="md" style={styles.message}>
      {children}
    </AppText>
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
  dialog: {
    width: '100%',
    maxWidth: 380,
    padding: 14,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    ...shadow.overlay,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  message: {
    lineHeight: 25,
    marginVertical: 6,
  },
  submit: {
    marginTop: 13,
  },
});
