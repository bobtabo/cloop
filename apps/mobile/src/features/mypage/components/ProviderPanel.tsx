/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';

import { isProviderAvailable, ProviderIcon } from '@/features/auth';
import { Panel, Tag } from '@/shared/components';
import { spacing } from '@/shared/theme';

import type { ProviderLink } from '../types';
import { MyPageRow } from './MyPageRow';

type ProviderPanelProps = {
  links: readonly ProviderLink[];
  /** ほかの操作が進んでいるあいだは押せない */
  disabled: boolean;
  onSelect: (link: ProviderLink) => void;
};

/**
 * ログイン方法（プロバイダーの連携状態）のパネルのコンポーネントです。
 * 連携中なら解除、未連携なら追加へ進みます。
 *
 * @param props - 連携状態・押せるか・選んだときの処理
 * @returns 描画する要素
 */
export function ProviderPanel({ links, disabled, onSelect }: ProviderPanelProps) {
  return (
    <Panel title="ログイン方法" icon="link">
      {links.map((link, index) => {
        const label = Provider.label(link.provider);
        // 未連携で、この環境で使えないプロバイダーは追加できない
        const available = link.linked || isProviderAvailable(link.provider);
        return (
          <MyPageRow
            key={link.provider}
            first={index === 0}
            leading={<ProviderIcon provider={link.provider} size={24} />}
            label={label}
            accessibilityLabel={link.linked ? `${label}の連携を解除` : `${label}を追加`}
            value={
              <View style={styles.tags}>
                {link.is_current && <Tag label="ログイン中" tone="neutral" />}
                <Tag label={link.linked ? '連携中' : '未連携'} tone={link.linked ? 'success' : 'neutral'} />
              </View>
            }
            disabled={disabled || !available}
            onPress={() => onSelect(link)}
          />
        );
      })}
    </Panel>
  );
}

const styles = StyleSheet.create({
  tags: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
});
