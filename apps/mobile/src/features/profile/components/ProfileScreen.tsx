import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Dialog, DialogMessage, Icon, OptionList, Panel, PillButton, Screen } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import { useProfile, type ProfileState } from '../hooks/useProfile';
import { ProfileHeader } from './ProfileHeader';
import { ProfileRow } from './ProfileRow';
import { ProviderPanel } from './ProviderPanel';
import { SettingsPanel } from './SettingsPanel';
import { WardrobePanel } from './WardrobePanel';

/** マイページ。 */
export function ProfileScreen() {
  const profile = useProfile();
  const loggedIn = profile.loggedInWith !== null;

  return (
    <Screen background={<SkyBackground />}>
      <ProfileHeader avatar={profile.avatar} loggedInWith={profile.loggedInWith} />
      <ProviderPanel isLinked={profile.isLinked} onSelect={profile.openProvider} />
      <SettingsPanel
        settings={profile.settings}
        onSelectRegion={() => profile.openSetting('region')}
        onSelectLifestyle={() => profile.openSetting('lifestyle')}
        onChangeTemperature={profile.setTemperatureTendency}
      />
      <WardrobePanel wardrobe={profile.wardrobe} onSelect={profile.openWardrobe} />
      <PillButton
        label="コーディネートの好みを設定"
        icon="sparkle"
        variant="primary"
        chevron
        onPress={() => profile.openSetting('stylePreference')}
        style={styles.preference}
      />
      <Panel>
        {loggedIn ? (
          <>
            <ProfileRow first leading={<Icon name="logout" />} label="ログアウト" onPress={profile.confirmLogout} />
            <ProfileRow
              leading={<Icon name="trash" color={colors.danger} />}
              label="退会（アカウントの削除）"
              danger
              onPress={profile.confirmDeleteAccount}
            />
          </>
        ) : (
          <ProfileRow first leading={<Icon name="profile" />} label="ログイン" onPress={profile.goToLogin} />
        )}
      </Panel>
      <ProfileDialogs profile={profile} />
    </Screen>
  );
}

/** マイページのダイアログ（プロバイダー連携・設定の選択・ログアウト・退会）。 */
function ProfileDialogs({ profile }: { profile: ProfileState }) {
  const { dialog, closeDialog } = profile;

  if (dialog.type === 'provider') {
    const { provider } = dialog;
    if (provider === profile.loggedInWith) {
      return (
        <Dialog visible title={provider} onClose={closeDialog}>
          <DialogMessage>デモでログイン中のプロバイダーです。</DialogMessage>
        </Dialog>
      );
    }
    const linked = profile.isLinked(provider);
    return (
      <Dialog
        visible
        title={provider}
        onClose={closeDialog}
        submit={{ label: linked ? '連携を解除' : '連携する', onPress: () => profile.toggleProviderLink(provider) }}
      >
        <DialogMessage>{`デモの連携を${linked ? '解除' : '有効化'}します。`}</DialogMessage>
      </Dialog>
    );
  }

  if (dialog.type === 'setting') {
    const { setting } = dialog;
    const { title, options } = profile.settingOptions[setting];
    return (
      <Dialog visible title={title} onClose={closeDialog}>
        <OptionList
          options={options}
          selected={profile.settings[setting]}
          onSelect={(value) => profile.selectSetting(setting, value)}
        />
      </Dialog>
    );
  }

  if (dialog.type === 'logout') {
    return (
      <Dialog visible title="ログアウト" onClose={closeDialog} submit={{ label: 'ログアウト', onPress: profile.logout }}>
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
        submit={{ label: 'デモをリセット', onPress: profile.deleteAccount, variant: 'danger' }}
      >
        <DialogMessage>このデモのアカウント連携・着用履歴・お気に入り・コーデの評価をリセットします。実際のアカウントは削除されません。</DialogMessage>
      </Dialog>
    );
  }

  return null;
}

/** 画面上部の空色のぼかし（Figma の radial-gradient を再現）。 */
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
  preference: {
    marginBottom: spacing.md,
  },
});
