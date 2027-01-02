/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { validateRichText } from '@cloop/api';
import { type DateString, type PolicyKind, toJstDate } from '@cloop/shared';

import { StaffCondition } from '../../domain/admin/condition/staff-condition';
import type { StaffRepository } from '../../domain/admin/repository/staff-repository';
import { PolicyVersionCondition } from '../../domain/policy/condition/policy-version-condition';
import { PolicyVersion, type PolicyVersionContent } from '../../domain/policy/entity/policy-version';
import type { PolicyVersionRepository } from '../../domain/policy/repository/policy-version-repository';
import { PolicyVersionVo } from '../../domain/policy/valueobject/policy-version-vo';
import { PublishedPolicyVo } from '../../domain/policy/valueobject/published-policy-vo';
import { ConflictError } from '../../errors/conflict-error';
import { NotFoundError } from '../../errors/not-found-error';
import { ValidationError } from '../../errors/validation-error';
import type { Logger } from '../../support/logging/logger';
import type { PolicyVersionAddDto } from './dto/policy-version-add-dto';

/** 利用規約・プライバシーポリシーの Service の依存。 */
export type PolicyServiceDeps = {
  policyVersions: PolicyVersionRepository;
  /** 更新した管理サイトのアカウント（名前を出す）。 */
  accounts: StaffRepository;
  now: () => Date;
  logger: Logger;
};

/**
 * 利用規約・プライバシーポリシー（版の下書き・更新・公開）の Service クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: PolicyServiceDeps) {}

  /**
   * 現在の日時を返します。
   *
   * @returns 現在の日時
   */
  now(): Date {
    return this.deps.now();
  }

  /**
   * ロガーを返します。
   *
   * @returns ロガー
   */
  get logger(): Logger {
    return this.deps.logger;
  }

  /**
   * 入力を確かめ、下書きの内容にします。
   *
   * @param dto - 入力の DTO
   * @returns 下書きの内容
   * @throws ValidationError 本文に使えない要素があるとき
   */
  contentOf(dto: PolicyVersionAddDto): PolicyVersionContent {
    const errors = validateRichText(dto.body, 'body');
    if (errors.length > 0) throw new ValidationError(errors);
    return { summary: dto.summary, body: dto.body as PolicyVersionContent['body'] };
  }

  /**
   * 種類の版を、版の番号の大きい順に返します。
   *
   * @param kind - 種類
   * @param forUpdate - 行をロックするか（トランザクションの中で呼びます）
   * @returns 版の一覧
   */
  versions(kind: PolicyKind, forUpdate = false): Promise<PolicyVersion[]> {
    return this.deps.policyVersions.findByCondition(new PolicyVersionCondition({ kind, forUpdate }));
  }

  /**
   * 版を返します。
   *
   * @param versions - 種類の版の一覧
   * @param number - 版の番号
   * @returns 版
   * @throws NotFoundError 版が無いとき
   */
  pick(versions: readonly PolicyVersion[], number: number): PolicyVersion {
    const found = versions.find((version) => version.number === number);
    if (found === undefined) throw new NotFoundError();
    return found;
  }

  /**
   * 今日（日本時間）に適用中の版を返します。
   *
   * @param kind - 種類
   * @returns 適用中の版
   * @throws NotFoundError 適用中の版が無いとき
   */
  async findPublished(kind: PolicyKind): Promise<PublishedPolicyVo> {
    const [current] = await this.deps.policyVersions.findByCondition(
      new PolicyVersionCondition({ kind, effectiveBy: toJstDate(this.now()) }),
    );
    if (current === undefined || current.effectiveOn === null) throw new NotFoundError();
    return new PublishedPolicyVo({ ...current, effectiveOn: current.effectiveOn });
  }

  /**
   * 新しい版の下書きを作ります（トランザクションの中で呼びます）。
   * 種類の版の行をロックしてから、番号を最後の版の次にします。
   *
   * @param kind - 種類
   * @param content - 内容
   * @param staffId - 作った管理サイトのアカウントの ID
   * @returns 作った下書き
   * @throws ConflictError 下書きがすでにあるとき（invalid_status）
   */
  async createDraft(kind: PolicyKind, content: PolicyVersionContent, staffId: number): Promise<PolicyVersion> {
    const versions = await this.versions(kind, true);
    if (versions.some((version) => version.isDraft)) throw new ConflictError('invalid_status');
    const number = (versions[0]?.number ?? 0) + 1;
    return this.deps.policyVersions.create(PolicyVersion.draft(kind, number, content, staffId, this.now()));
  }

  /**
   * 公開する適用開始日を確かめます。
   * 今日より前の日、公開済みの版の適用開始日より前の日は受け付けません（適用開始日は、版の番号の順に並べる）。
   *
   * @param versions - 種類の版の一覧
   * @param effectiveOn - 適用開始日
   * @throws ValidationError 適用開始日が今日より前・公開済みの版より前のとき（out_of_range）
   */
  checkEffectiveOn(versions: readonly PolicyVersion[], effectiveOn: DateString): void {
    const latest = versions.find((version) => version.effectiveOn !== null)?.effectiveOn ?? null;
    if (effectiveOn < toJstDate(this.now()) || (latest !== null && effectiveOn < latest)) {
      throw new ValidationError([{ field: 'effective_on', code: 'out_of_range' }]);
    }
  }

  /**
   * 版を保存します（下書きの更新・公開）。
   *
   * @param policyVersion - 版
   * @param version - 読んだときのバージョン
   * @throws ConflictError バージョンが違うとき（version_conflict）
   */
  save(policyVersion: PolicyVersion, version: number): Promise<void> {
    return this.deps.policyVersions.update(policyVersion, version);
  }

  /**
   * 管理サイトに出す値オブジェクトを、今日の状態で作ります（最後に更新した人の名前つき）。
   *
   * @param versions - 種類の版の一覧（適用中の版を決めるため、すべて）
   * @param targets - 値オブジェクトにする版
   * @returns 値オブジェクトの一覧
   */
  async toVos(versions: readonly PolicyVersion[], targets: readonly PolicyVersion[]): Promise<PolicyVersionVo[]> {
    const today = toJstDate(this.now());
    // 版の番号の大きい順のため、今日までに適用を始めた最初の版が適用中
    const current = versions.find((version) => version.effectiveOn !== null && version.effectiveOn <= today) ?? null;
    const ids = [...new Set(targets.map((target) => target.updatedStaffId))];
    const accounts = ids.length === 0 ? [] : await this.deps.accounts.findByCondition(new StaffCondition({ ids }));
    const names = new Map(accounts.map((account) => [account.requiredId, account.displayName]));
    return targets.map((target) =>
      PolicyVersionVo.of(target, today, current?.number ?? null, names.get(target.updatedStaffId) ?? ''),
    );
  }
}
