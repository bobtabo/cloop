/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Dialog, DialogMessage, Icon, OptionList, Panel, Screen } from '@/shared/components';
import { colors } from '@/shared/theme';

import { useMyPage, type MyPageState } from '../hooks/useMyPage';
import { MyPageHeader } from './MyPageHeader';
import { MyPageRow } from './MyPageRow';
import { ProviderPanel } from './ProviderPanel';
import { SettingsPanel } from './SettingsPanel';
import { WardrobePanel } from './WardrobePanel';

/**
 * マイページのコンポーネントです。
 *
 * @returns 描画する要素
 */
export function MyPageScreen() {
  const myPage = useMyPage();
  const loggedIn = myPage.loggedInWith !== null;

  return (
    <Screen background={<SkyBackground />}>
      <MyPageHeader avatar={myPage.avatar} loggedInWith={myPage.loggedInWith} />
      <ProviderPanel isLinked={myPage.isLinked} onSelect={myPage.openProvider} />
      <SettingsPanel
        settings={myPage.settings}
        onSelectRegion={() => myPage.openSetting('region')}
        onSelectLifestyle={() => myPage.openSetting('lifestyle')}
        onChangeTemperature={myPage.setTemperatureTendency}
      />
      <WardrobePanel wardrobe={myPage.wardrobe} onSelect={myPage.openWardrobe} />
      <Panel>
        {loggedIn ? (
          <>
            <MyPageRow first leading={<Icon name="logout" />} label="ログアウト" onPress={myPage.confirmLogout} />
            <MyPageRow
              leading={<Icon name="trash" color={colors.danger} />}
              label="退会（アカウントの削除）"
              danger
              onPress={myPage.confirmDeleteAccount}
            />
          </>
        ) : (
          <MyPageRow first leading={<Icon name="profile" />} label="ログイン" onPress={myPage.goToLogin} />
        )}
      </Panel>
      <MyPageDialogs myPage={myPage} />
    </Screen>
  );
}

/**
 * マイページのダイアログ（プロバイダー連携・設定の選択・ログアウト・退会）のコンポーネントです。
 *
 * @param props - マイページの状態と操作
 * @returns 描画する要素
 */
function MyPageDialogs({ myPage }: { myPage: MyPageState }) {
  const { dialog, closeDialog } = myPage;

  if (dialog.type === 'provider') {
    const { provider } = dialog;
    if (provider === myPage.loggedInWith) {
      return (
        <Dialog visible title={Provider.label(provider)} onClose={closeDialog}>
          <DialogMessage>デモでログイン中のプロバイダーです。</DialogMessage>
        </Dialog>
      );
    }
    const linked = myPage.isLinked(provider);
    return (
      <Dialog
        visible
        title={Provider.label(provider)}
        onClose={closeDialog}
        submit={{
          label: linked ? '連携を解除' : '連携する',
          onPress: () => myPage.toggleProviderLink(provider),
          network: true,
        }}
      >
        <DialogMessage>{`デモの連携を${linked ? '解除' : '有効化'}します。`}</DialogMessage>
      </Dialog>
    );
  }

  if (dialog.type === 'setting') {
    const { setting } = dialog;
    const { title, options, labelOf } = myPage.settingOptions[setting];
    return (
      <Dialog visible title={title} onClose={closeDialog}>
        <OptionList
          options={options}
          labelOf={labelOf}
          selected={myPage.settings[setting]}
          onSelect={(value) => myPage.selectSetting(setting, value)}
        />
      </Dialog>
    );
  }

  if (dialog.type === 'logout') {
    return (
      <Dialog visible title="ログアウト" onClose={closeDialog} submit={{ label: 'ログアウト', onPress: myPage.logout }}>
        <DialogMessage>デモからログアウトしますか？</DialogMessage>
      </Dialog>
    );
  }

  if (dialog.type === 'deleteAccount') {
    return (
      <Dialog
        visible
        title="退会"
        onClose={closeDialog}
        submit={{ label: 'デモをリセット', onPress: myPage.deleteAccount, variant: 'danger', network: true }}
      >
        <DialogMessage>
          このデモのアカウント連携・着用履歴・お気に入り・コーデの評価をリセットします。実際のアカウントは削除されません。
        </DialogMessage>
      </Dialog>
    );
  }

  return null;
}

/**
 * 画面上部の空色のぼかしのコンポーネントです（Figma の radial-gradient を再現します）。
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
  sky: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 260,
  },
});
