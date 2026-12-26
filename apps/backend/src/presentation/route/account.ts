import type { Context } from 'hono';
import { Hono } from 'hono';

import { Provider, toJstDateTime } from '@cloop/shared';
import {
  type AccountDeps,
  addProvider,
  getSettings,
  listProviders,
  type ProviderLinkState,
  removeProvider,
  updateSettings,
} from '../../application/usecase/account/accounts';
import { NotFoundError } from '../../domain/error';
import type { AppEnv, BodyOf } from '../http/env';
import { type Authenticator, requireUserId } from '../middleware/authenticate';
import { validate } from '../middleware/validate';
import { toSocialAuthorization } from './auth';

const toProviderLink = (state: ProviderLinkState) => ({
  provider: state.provider,
  linked: state.linked,
  is_current: state.isCurrent,
  linked_at: state.linkedAt ? toJstDateTime(state.linkedAt) : null,
});

/** 利用設定・認証プロバイダーの API（#27・#28・#32）。 */
export function accountRoute(deps: Omit<AccountDeps, 'logger'> & { authenticate: Authenticator }) {
  const accountDeps = (c: Context<AppEnv>): AccountDeps => ({ ...deps, logger: c.get('logger') });

  return new Hono<AppEnv>()
    .get('/settings', deps.authenticate, async (c) => {
      const settings = await getSettings(deps, requireUserId(c));
      return c.json({
        region: settings.region,
        temperature_tendency: settings.temperatureTendency,
        lifestyle: settings.lifestyle,
        version: settings.version,
      });
    })
    .put('/settings/update', deps.authenticate, validate('updateSettings'), async (c) => {
      const body = c.get('input').body as BodyOf<'updateSettings'>;
      await updateSettings(
        deps,
        requireUserId(c),
        { region: body.region, temperatureTendency: body.temperature_tendency, lifestyle: body.lifestyle ?? null },
        body.version,
      );
      return c.json({ message: 'SUCCESS' });
    })
    .get('/providers', deps.authenticate, async (c) => {
      const states = await listProviders(deps, requireUserId(c));
      return c.json({ data: states.map(toProviderLink) });
    })
    .post('/providers/store', deps.authenticate, validate('createProvider'), async (c) => {
      const body = c.get('input').body as BodyOf<'createProvider'>;
      const state = await addProvider(accountDeps(c), requireUserId(c), toSocialAuthorization(body));
      return c.json(toProviderLink(state));
    })
    .delete('/providers/:provider/delete', deps.authenticate, validate('deleteProvider'), async (c) => {
      const { provider } = c.get('input').path as { provider: unknown };
      // validate が区分値を確かめる（ここは型を絞るだけ）
      if (!Provider.is(provider)) throw new NotFoundError();
      await removeProvider(accountDeps(c), requireUserId(c), provider);
      return c.json({ message: 'SUCCESS' });
    });
}
