/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider } from '@cloop/shared';
import { authProviders, ProviderIcon, type AuthProvider } from '@/features/auth';
import { Panel, Tag } from '@/shared/components';

import { MyPageRow } from './MyPageRow';

type ProviderPanelProps = {
  isLinked: (provider: AuthProvider) => boolean;
  onSelect: (provider: AuthProvider) => void;
};

/**
 * 認証プロバイダーの連携状態のコンポーネントです。
 *
 * @param props - 連携しているかの判定・選んだときの処理
 * @returns 描画する要素
 */
export function ProviderPanel({ isLinked, onSelect }: ProviderPanelProps) {
  return (
    <Panel title="認証プロバイダー" icon="link">
      {authProviders.map((provider, index) => {
        const linked = isLinked(provider);
        return (
          <MyPageRow
            key={provider}
            first={index === 0}
            leading={<ProviderIcon provider={provider} size={24} />}
            label={Provider.label(provider)}
            value={<Tag label={linked ? '連携中' : '未連携'} tone={linked ? 'success' : 'neutral'} />}
            onPress={() => onSelect(provider)}
          />
        );
      })}
    </Panel>
  );
}
