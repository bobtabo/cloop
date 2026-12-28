/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError } from '@cloop/api';
import { Provider } from '@cloop/shared';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { PolicyLinks } from '@/features/auth';
import {
  AppText,
  Dialog,
  DialogMessage,
  ErrorState,
  Icon,
  OptionList,
  Panel,
  PillButton,
  Screen,
} from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import { useMyPage, type MyPageState } from '../hooks/useMyPage';
import type { MyPageData } from '../types';
import { MyPageHeader } from './MyPageHeader';
import { MyPageRow } from './MyPageRow';
import { ProviderPanel } from './ProviderPanel';
import { SettingsPanel } from './SettingsPanel';
import { WardrobePanel } from './WardrobePanel';

/**
 * マイページの画面です。
 * 利用設定・ログイン方法・ログアウト・退会と、利用規約などへのリンクを出します。
 *
 * @returns 描画する要素
 */
export function MyPageScreen() {
  const myPage = useMyPage();
  const { load } = myPage;

  return (
    <Screen background={<SkyBackground />}>
      {load.type === 'loading' && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="読み込み中" />
        </View>
      )}
      {load.type === 'error' && <ErrorState message={describeApiError(load.error).message} onRetry={myPage.reload} />}
      {load.type === 'loaded' && <Loaded myPage={myPage} data={load.data} />}
    </Screen>
  );
}

/**
 * 読み込めたときのマイページの中身のコンポーネントです。
 *
 * @param props - マイページの状態・読み込んだ内容
 * @returns 描画する要素
 */
function Loaded({ myPage, data }: { myPage: MyPageState; data: MyPageData }) {
  const busy = myPage.busy !== null;
  return (
    <>
      <MyPageHeader avatarUrl={data.me.avatar_url ?? null} loggedInWith={data.me.login_provider} />
      {myPage.setup && (
        <Panel>
          <View style={styles.setup} accessibilityLabel="はじめての設定">
            <AppText size="md" weight="bold">
              ようこそ。服装の提案に使う活動地域を設定してください。
            </AppText>
            <PillButton label="あとで設定する" onPress={myPage.skipSetup} />
          </View>
        </Panel>
      )}
      <SettingsPanel
        settings={data.settings}
        disabled={busy}
        onSelectRegion={() => myPage.openSetting('region')}
        onSelectLifestyle={() => myPage.openSetting('lifestyle')}
        onChangeTemperature={(value) => myPage.saveSettings({ temperature_tendency: value })}
      />
      <ProviderPanel links={data.providers} disabled={busy} onSelect={myPage.selectProvider} />
      <WardrobePanel wardrobe={myPage.wardrobe} onSelect={myPage.openWardrobe} />
      <Panel>
        <MyPageRow
          first
          leading={<Icon name="logout" />}
          label="ログアウト"
          disabled={busy}
          onPress={myPage.confirmLogout}
        />
        <MyPageRow
          leading={<Icon name="trash" color={colors.danger} />}
          label="退会（アカウントの削除）"
          danger
          disabled={busy}
          onPress={myPage.confirmWithdraw}
        />
      </Panel>
      <PolicyLinks />
      <MyPageDialogs myPage={myPage} data={data} />
    </>
  );
}

/**
 * マイページのダイアログのコンポーネントです。
 *
 * @param props - マイページの状態・読み込んだ内容
 * @returns 描画する要素
 */
function MyPageDialogs({ myPage, data }: { myPage: MyPageState; data: MyPageData }) {
  const { dialog, dialogError, closeDialog, busy } = myPage;
  // 進んでいるあいだは閉じない（結果を出す先がなくなるため）
  /** ダイアログを閉じます（処理中は閉じません）。 */
  const close = () => {
    if (!busy) closeDialog();
  };
  const errorText = dialogError && (
    <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert">
      {dialogError}
    </AppText>
  );

  if (dialog.type === 'unlink') {
    const { provider } = dialog;
    return (
      <Dialog
        visible
        title="連携の解除"
        onClose={close}
        submit={{
          label: '解除する',
          /** プロバイダーとの連携を解除します。 */
          onPress: () => myPage.unlink(provider),
          variant: 'danger',
          busy: busy === 'unlink',
          network: true,
        }}
      >
        <DialogMessage>{`${Provider.label(provider)}の連携を解除しますか？`}</DialogMessage>
        {errorText}
      </Dialog>
    );
  }

  if (dialog.type === 'setting') {
    const { setting } = dialog;
    const { title, options, labelOf } = myPage.settingOptions[setting];
    return (
      <Dialog visible title={title} onClose={close}>
        <OptionList
          options={options}
          labelOf={labelOf}
          selected={data.settings[setting] ?? ''}
          onSelect={(value) => myPage.saveSettings({ [setting]: value })}
        />
      </Dialog>
    );
  }

  if (dialog.type === 'logout') {
    return (
      <Dialog
        visible
        title="ログアウト"
        onClose={close}
        submit={{ label: 'ログアウト', onPress: myPage.logout, busy: busy === 'logout' }}
      >
        <DialogMessage>ログアウトしますか？</DialogMessage>
      </Dialog>
    );
  }

  if (dialog.type === 'withdraw') {
    return (
      <Dialog
        visible
        title="退会"
        onClose={close}
        submit={{ label: '次へ', onPress: myPage.reauthenticate, variant: 'danger', network: true }}
      >
        <DialogMessage>
          アイテム・着用履歴・利用設定など、すべてのデータを削除します。元には戻せません。退会しますか？
        </DialogMessage>
      </Dialog>
    );
  }

  if (dialog.type === 'reauthenticate') {
    const linked = data.providers.filter((link) => link.linked).map((link) => link.provider);
    return (
      <Dialog visible title="本人確認" onClose={close}>
        <DialogMessage>退会の前に、もう一度ログインして本人であることを確かめます。</DialogMessage>
        <View style={styles.reauth}>
          {linked.map((provider) => (
            <PillButton
              key={provider}
              label={`${Provider.label(provider)}で確かめて退会する`}
              variant="danger"
              busy={busy === 'withdraw'}
              submit
              onPress={() => myPage.withdraw(provider)}
            />
          ))}
        </View>
        {errorText}
      </Dialog>
    );
  }

  return null;
}

/**
 * マイページの上部の背景のコンポーネントです。
 *
 * @returns 描画する要素
 */
function SkyBackground() {
  return (
    <View style={styles.sky} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="sky" cx="50%" cy="40%" rx="60%" ry="60%">
            <Stop offset="0.38" stopColor={colors.sky} stopOpacity={1} />
            <Stop offset="1" stopColor={colors.sky} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#sky)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  setup: {
    gap: spacing.sm,
  },
  reauth: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  sky: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 260,
  },
});
