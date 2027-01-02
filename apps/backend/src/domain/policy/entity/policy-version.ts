/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';
import type { DateString, PolicyKind, PolicyVersionStatus } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** 利用規約・プライバシーポリシーの版の列（policy_versions）。 */
export type PolicyVersionFields = {
  /** 未登録は null。 */
  id: number | null;
  kind: PolicyKind;
  number: number;
  summary: string;
  body: components['schemas']['RichText'];
  /** 下書きは null。 */
  effectiveOn: DateString | null;
  publishedStaffId: number | null;
  publishedAt: Date | null;
  createdStaffId: number;
  updatedStaffId: number;
  version: number;
  createdAt: Date;
  updatedAt: Date;
};

/** 下書きの内容。 */
export type PolicyVersionContent = Pick<PolicyVersionFields, 'summary' | 'body'>;

/**
 * 利用規約・プライバシーポリシーの版（policy_versions の 1 行）のエンティティクラスです。
 * 状態は列に持たず、今日（日本時間）と適用開始日から決めます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class PolicyVersion {
  id!: number | null;
  kind!: PolicyKind;
  number!: number;
  summary!: string;
  body!: components['schemas']['RichText'];
  effectiveOn!: DateString | null;
  publishedStaffId!: number | null;
  publishedAt!: Date | null;
  createdStaffId!: number;
  updatedStaffId!: number;
  version!: number;
  createdAt!: Date;
  updatedAt!: Date;

  /**
   * コンストラクタです。
   *
   * @param fields - 列の値
   */
  constructor(fields: PolicyVersionFields) {
    assign(this, fields);
  }

  /**
   * 新しい版の下書きを作ります。
   *
   * @param kind - 種類
   * @param number - 版の番号
   * @param content - 内容
   * @param staffId - 作った管理サイトのアカウントの ID
   * @param now - 現在の日時
   * @returns 下書きの版
   */
  static draft(
    kind: PolicyKind,
    number: number,
    content: PolicyVersionContent,
    staffId: number,
    now: Date,
  ): PolicyVersion {
    return new PolicyVersion({
      ...content,
      id: null,
      kind,
      number,
      effectiveOn: null,
      publishedStaffId: null,
      publishedAt: null,
      createdStaffId: staffId,
      updatedStaffId: staffId,
      version: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  /**
   * 登録済みの ID を返します。
   *
   * @returns 版の ID
   * @throws Error 未登録のとき（呼び出しの誤り）
   */
  get requiredId(): number {
    if (this.id === null) throw new Error('未登録の版です');
    return this.id;
  }

  /**
   * 下書きかを返します。
   *
   * @returns 下書きなら true
   */
  get isDraft(): boolean {
    return this.effectiveOn === null;
  }

  /**
   * 今日の状態を返します。
   *
   * @param today - 今日（日本時間）
   * @param currentNumber - 今日に適用中の版の番号（無ければ null）
   * @returns 状態（下書き・適用予定・適用中・過去の版）
   */
  statusOn(today: DateString, currentNumber: number | null): PolicyVersionStatus {
    if (this.effectiveOn === null) return 'draft';
    if (this.effectiveOn > today) return 'scheduled';
    return this.number === currentNumber ? 'published' : 'archived';
  }

  /**
   * 下書きの内容を変えます。
   *
   * @param content - 新しい内容
   * @param staffId - 更新した管理サイトのアカウントの ID
   * @param version - 読んだときのバージョン（保存すると 1 増える）
   * @param now - 現在の日時
   */
  edit(content: PolicyVersionContent, staffId: number, version: number, now: Date): void {
    assign(this, { ...content, updatedStaffId: staffId, version: version + 1, updatedAt: now });
  }

  /**
   * 適用開始日を決めて公開します。
   *
   * @param effectiveOn - 適用開始日（日本時間）
   * @param staffId - 公開した管理サイトのアカウントの ID
   * @param version - 読んだときのバージョン（保存すると 1 増える）
   * @param now - 現在の日時
   */
  publish(effectiveOn: DateString, staffId: number, version: number, now: Date): void {
    assign(this, {
      effectiveOn,
      publishedStaffId: staffId,
      publishedAt: now,
      updatedStaffId: staffId,
      version: version + 1,
      updatedAt: now,
    });
  }
}
