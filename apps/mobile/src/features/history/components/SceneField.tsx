/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Scene } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';

import { ToggleChip } from '@/shared/components';
import { spacing } from '@/shared/theme';

import { type WearScene, wearScenes } from '../types';
import { EditorField } from './EditorField';

type SceneFieldProps = {
  scene: WearScene | null;
  error: string | null;
  disabled: boolean;
  onSelect: (scene: WearScene | null) => void;
};

/**
 * 着用シーン（任意）を選ぶ欄のコンポーネントです。
 *
 * @param props - 選んでいるシーン・誤り・押せないか・選ぶ処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SceneField({ scene: selected, error, disabled, onSelect }: SceneFieldProps) {
  return (
    <EditorField label="着用シーン（任意）" error={error}>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="着用シーン">
        <ToggleChip
          label="指定しない"
          role="radio"
          selected={selected === null}
          onPress={() => onSelect(null)}
          disabled={disabled}
        />
        {wearScenes.map((scene) => (
          <ToggleChip
            key={scene}
            label={Scene.label(scene)}
            role="radio"
            selected={selected === scene}
            onPress={() => onSelect(scene)}
            disabled={disabled}
          />
        ))}
      </View>
    </EditorField>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
