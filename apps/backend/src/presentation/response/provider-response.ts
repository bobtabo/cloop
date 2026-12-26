import { toJstDateTime } from '@cloop/shared';

import type { ProviderLinkVo } from '../../domain/user/valueobject/provider-link-vo';

/** 認証プロバイダーの API の応答。 */
export class ProviderResponse {
  static link(vo: ProviderLinkVo) {
    return {
      provider: vo.provider,
      linked: vo.linked,
      is_current: vo.isCurrent,
      linked_at: vo.linkedAt ? toJstDateTime(vo.linkedAt) : null,
    };
  }

  static list(vos: ProviderLinkVo[]) {
    return { data: vos.map((vo) => ProviderResponse.link(vo)) };
  }
}
