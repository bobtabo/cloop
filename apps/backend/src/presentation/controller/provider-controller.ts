import type { Context } from 'hono';

import { Provider } from '@cloop/shared';
import type { SocialAuthVerifier } from '../../application/port/auth';
import type { TransactionRunner } from '../../application/port/transaction';
import { ProviderAddDto } from '../../application/usecase/provider/dto/provider-add-dto';
import { ProviderDeleteDto } from '../../application/usecase/provider/dto/provider-delete-dto';
import { ProviderListDto } from '../../application/usecase/provider/dto/provider-list-dto';
import { ProviderAdd } from '../../application/usecase/provider/provider-add';
import { ProviderDelete } from '../../application/usecase/provider/provider-delete';
import { ProviderList } from '../../application/usecase/provider/provider-list';
import { ProviderService, type ProviderServiceDeps } from '../../application/usecase/provider/provider-service';
import { NotFoundError } from '../../domain/error';
import type { AppEnv, BodyOf } from '../http/env';
import { requireSessionToken, requireUserId } from '../middleware/authenticate';
import { ProviderResponse } from '../response/provider-response';
import { toSocialAuthorization } from './social-authorization-request';

export type ProviderControllerDeps = Omit<ProviderServiceDeps, 'logger'> & {
  transactions: TransactionRunner;
  /** ソーシャルログイン（Google・LINE・Amazon）の認証結果の検証。 */
  verifier: SocialAuthVerifier;
};

/** 認証プロバイダーの連携の API。 */
export class ProviderController {
  constructor(private readonly deps: ProviderControllerDeps) {}

  /** リクエストのロガーを使う Service。 */
  private service(c: Context<AppEnv>): ProviderService {
    return new ProviderService({ ...this.deps, logger: c.get('logger') });
  }

  async list(c: Context<AppEnv>) {
    const vos = await new ProviderList(this.service(c)).execute(
      new ProviderListDto(requireUserId(c), requireSessionToken(c)),
    );
    return c.json(ProviderResponse.list(vos));
  }

  /** プロバイダーの追加。追加するプロバイダーで認証してから紐付ける。 */
  async add(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createProvider'>;
    const userId = requireUserId(c);
    const identity = await this.deps.verifier.verify(toSocialAuthorization(body));
    const vo = await new ProviderAdd(this.service(c)).execute(
      new ProviderAddDto(userId, requireSessionToken(c), identity),
    );
    return c.json(ProviderResponse.link(vo));
  }

  async delete(c: Context<AppEnv>) {
    const { provider } = c.get('input').path as { provider: unknown };
    // validate が区分値を確かめる（ここは型を絞るだけ）
    if (!Provider.is(provider)) throw new NotFoundError();
    await new ProviderDelete(this.service(c), this.deps.transactions).execute(
      new ProviderDeleteDto(requireUserId(c), provider),
    );
    return c.json({ message: 'SUCCESS' });
  }
}
