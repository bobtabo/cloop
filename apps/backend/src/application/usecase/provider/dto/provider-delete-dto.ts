import type { Provider } from '@cloop/shared';

/** プロバイダーの解除の入力。 */
export class ProviderDeleteDto {
  constructor(
    readonly userId: number,
    readonly provider: Provider,
  ) {}
}
