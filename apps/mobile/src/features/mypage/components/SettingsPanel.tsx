/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Lifestyle, Region, TemperatureTendency as TemperatureTendencyEnum } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';

import { Icon, Panel, ToggleChip } from '@/shared/components';

import { temperatureTendencies, type Settings, type TemperatureTendency } from '../types';
import { MyPageRow } from './MyPageRow';

type SettingsPanelProps = {
  settings: Settings;
  /** 保存しているあいだは押せない */
  disabled: boolean;
  onSelectRegion: () => void;
  onSelectLifestyle: () => void;
  onChangeTemperature: (value: TemperatureTendency) => void;
};

/**
 * 利用設定（活動地域・体感の傾向・ライフスタイル）のコンポーネントです。
 *
 * @param props - 利用設定・各項目を選ぶときの処理
 * @returns 描画する要素
 */
export function SettingsPanel({
  settings,
  disabled,
  onSelectRegion,
  onSelectLifestyle,
  onChangeTemperature,
}: SettingsPanelProps) {
  return (
    <Panel title="利用設定" icon="settings">
      <MyPageRow
        first
        leading={<Icon name="pin" />}
        label="活動地域"
        value={settings.region ? Region.label(settings.region) : '未設定'}
        disabled={disabled}
        onPress={onSelectRegion}
      />
      <MyPageRow
        leading={<Icon name="temperature" />}
        label="体感の傾向"
        value={
          <View style={styles.segmented} accessibilityRole="radiogroup">
            {temperatureTendencies.map((value) => (
              <ToggleChip
                key={value}
                label={TemperatureTendencyEnum.label(value)}
                selected={settings.temperature_tendency === value}
                disabled={disabled}
                onPress={() => {
                  if (settings.temperature_tendency !== value) onChangeTemperature(value);
                }}
                role="radio"
                style={styles.segment}
              />
            ))}
          </View>
        }
      />
      <MyPageRow
        leading={<Icon name="bell" />}
        label="ライフスタイル"
        value={settings.lifestyle ? Lifestyle.label(settings.lifestyle) : '未設定'}
        disabled={disabled}
        onPress={onSelectLifestyle}
      />
    </Panel>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: 'row',
    gap: 3,
    paddingVertical: 4,
  },
  segment: {
    paddingHorizontal: 8,
  },
});
