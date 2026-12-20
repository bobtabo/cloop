import { authProviders, ProviderIcon, type AuthProvider } from '@/features/auth';
import { Panel, Tag } from '@/shared/components';

import { ProfileRow } from './ProfileRow';

type ProviderPanelProps = {
  isLinked: (provider: AuthProvider) => boolean;
  onSelect: (provider: AuthProvider) => void;
};

/** 認証プロバイダーの連携状態。 */
export function ProviderPanel({ isLinked, onSelect }: ProviderPanelProps) {
  return (
    <Panel title="認証プロバイダー" icon="link">
      {authProviders.map((provider, index) => {
        const linked = isLinked(provider);
        return (
          <ProfileRow
            key={provider}
            first={index === 0}
            leading={<ProviderIcon provider={provider} size={24} />}
            label={provider}
            value={<Tag label={linked ? '連携中' : '未連携'} tone={linked ? 'success' : 'neutral'} />}
            onPress={() => onSelect(provider)}
          />
        );
      })}
    </Panel>
  );
}
