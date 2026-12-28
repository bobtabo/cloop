/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';

import { AppText, Icon, Panel } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import type { WearRecord } from '../types';
import { DetailRow } from './DetailRow';
import { FeelingIcon } from './WearIcons';

/**
 * 評価（体感評価・満足度・メモ）のパネルのコンポーネントです。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function EvaluationPanel({ record }: { record: WearRecord }) {
  const { feeling, satisfaction } = record;
  return (
    <Panel title="評価" icon="like" style={styles.panel}>
      <DetailRow
        label="体感評価"
        value={feeling ? Feeling.label(feeling) : '未登録'}
        muted={!feeling}
        leading={feeling && <FeelingIcon feeling={feeling} size={20} />}
      />
      <View
        style={styles.row}
        accessible
        accessibilityLabel={`満足度：${satisfaction ? `5段階中${satisfaction}` : '未登録'}`}
      >
        <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
          満足度
        </AppText>
        {satisfaction ? (
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Icon
                key={value}
                name="star"
                size={20}
                color={value <= satisfaction ? colors.star : colors.starEmpty}
                // 満たない星は線だけにして、色以外でも区別できるようにする
                fill={value <= satisfaction ? colors.star : undefined}
              />
            ))}
          </View>
        ) : (
          <AppText size="md" color={colors.textMuted}>
            未登録
          </AppText>
        )}
      </View>
      <DetailRow label="メモ" value={record.memo || 'なし'} muted={!record.memo} last />
    </Panel>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 40,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.border,
  },
  label: {
    width: 108,
  },
  panel: {
    paddingBottom: spacing.sm,
  },
  stars: {
    flexDirection: 'row',
    gap: spacing.xxs,
  },
});
