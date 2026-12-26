import type { Provider } from '@cloop/shared';

/** ログイン中のユーザー（マイページ上部）。 */
export class UserMeVo {
  constructor(
    readonly loginProvider: Provider,
    /** ログイン中のプロバイダーの連携のアバター（解除済み・未設定・Amazon は null）。 */
    readonly avatarUrl: string | null,
  ) {}
}
