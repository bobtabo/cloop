import { toJstDateTime } from '@cloop/shared';

import type { ProviderLinkVo } from '../../domain/user/valueobject/provider-link-vo';
import { toSnakeCase } from '../../support/mappers/case';

/** 認証プロバイダーの API の応答。 */
export class ProviderResponse {
  static link(vo: ProviderLinkVo) {
    return toSnakeCase(vo, { formatDate: toJstDateTime });
  }

  static list(vos: ProviderLinkVo[]) {
    return { data: vos.map((vo) => ProviderResponse.link(vo)) };
  }
}
