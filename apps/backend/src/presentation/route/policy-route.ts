/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Hono } from 'hono';

import { PolicyController, type PolicyControllerDeps } from '../controller/policy-controller';
import type { AppEnv } from '../http/env';
import type { Authenticator } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/**
 * 管理サイトの利用規約・プライバシーポリシーの管理の Route を作ります。
 *
 * @param deps - Controller の依存と、管理サイトの認証
 * @returns ルート
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export function policyRoute(deps: PolicyControllerDeps & { authenticateAdmin: Authenticator }) {
  const controller = new PolicyController(deps);
  const base = '/admin/policies/:kind/versions';
  return new Hono<AppEnv>()
    .get(base, deps.authenticateAdmin, validate('listPolicyVersions'), (c) => controller.list(c))
    .post(`${base}/store`, deps.authenticateAdmin, validate('storePolicyVersion'), (c) => controller.store(c))
    .get(`${base}/:number`, deps.authenticateAdmin, validate('getPolicyVersion'), (c) => controller.detail(c))
    .put(`${base}/:number/update`, deps.authenticateAdmin, validate('updatePolicyVersion'), (c) => controller.update(c))
    .post(`${base}/:number/publication/store`, deps.authenticateAdmin, validate('storePolicyPublication'), (c) =>
      controller.publish(c),
    );
}
