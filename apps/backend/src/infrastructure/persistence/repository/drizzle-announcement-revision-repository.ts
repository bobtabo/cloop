/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { desc } from 'drizzle-orm';

import type { AnnouncementRevisionCondition } from '../../../domain/announcement/condition/announcement-revision-condition';
import {
  AnnouncementRevision,
  type AnnouncementRevisionFields,
} from '../../../domain/announcement/entity/announcement-revision';
import type { AnnouncementRevisionRepository } from '../../../domain/announcement/repository/announcement-revision-repository';
import { announcementRevisions } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';

/**
 * お知らせの改定履歴（announcement_revisions）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleAnnouncementRevisionRepository implements AnnouncementRevisionRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクション
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまのトランザクションの実行者を返します。
   *
   * @returns 実行者
   */
  private get db() {
    return this.transactions.executor();
  }

  /** {@inheritDoc AnnouncementRevisionRepository.findByCondition} */
  async findByCondition(condition: AnnouncementRevisionCondition): Promise<AnnouncementRevision[]> {
    const rows = await this.db
      .select()
      .from(announcementRevisions)
      .where(conditionWhere(announcementRevisions, condition))
      .orderBy(desc(announcementRevisions.revision));
    return rows.map(
      (row) => new AnnouncementRevision({ ...row, body: row.body as AnnouncementRevisionFields['body'] }),
    );
  }

  /** {@inheritDoc AnnouncementRevisionRepository.create} */
  async create(revision: AnnouncementRevision): Promise<void> {
    await this.db.insert(announcementRevisions).values(columnValues(announcementRevisions, revision));
  }
}
