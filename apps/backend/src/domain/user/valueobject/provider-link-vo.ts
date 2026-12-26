import type { Provider } from '@cloop/shared';

/** プロバイダーの連携の状態（連携していない種類も含める）。 */
export class ProviderLinkVo {
  constructor(
    readonly provider: Provider,
    readonly linked: boolean,
    /** ログイン中のプロバイダーなら true。 */
    readonly isCurrent: boolean,
    readonly linkedAt: Date | null,
  ) {}
}
