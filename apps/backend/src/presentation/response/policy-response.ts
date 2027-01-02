/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { toJstDateTime } from '@cloop/shared';

import type { PolicyVersionVo } from '../../domain/policy/valueobject/policy-version-vo';
import type { PublishedPolicyVo } from '../../domain/policy/valueobject/published-policy-vo';
import { toSnakeCase } from '../../support/mappers/case';

/**
 * 利用規約・プライバシーポリシーの Response クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyResponse {
  /**
   * 版（本文を除く）を、API の形にします。
   *
   * @param vo - 版
   * @returns 応答の本文
   */
  static summary(vo: PolicyVersionVo) {
    const { body: _body, ...summary } = vo;
    return toSnakeCase(summary, { formatDate: toJstDateTime });
  }

  /**
   * 版を、API の形にします（本文は、Tiptap の JSON のまま返す）。
   *
   * @param vo - 版
   * @returns 応答の本文
   */
  static version(vo: PolicyVersionVo) {
    return { ...PolicyResponse.summary(vo), body: vo.body };
  }

  /**
   * 版の一覧を、API の形にします。
   *
   * @param vos - 版の一覧
   * @returns 応答の本文
   */
  static versions(vos: readonly PolicyVersionVo[]) {
    return { data: vos.map((vo) => PolicyResponse.summary(vo)) };
  }

  /**
   * 適用中の利用規約・プライバシーポリシーを、API の形にします（本文は、Tiptap の JSON のまま返す）。
   *
   * @param vo - 適用中の版
   * @returns 応答の本文
   */
  static published(vo: PublishedPolicyVo) {
    const { body, ...rest } = vo;
    return { ...toSnakeCase(rest, { formatDate: toJstDateTime }), body };
  }
}
