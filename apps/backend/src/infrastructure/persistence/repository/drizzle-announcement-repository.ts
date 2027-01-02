/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AnnouncementStatus } from '@cloop/shared';
import { and, count, desc, eq, gt, isNotNull, isNull, lte, or } from 'drizzle-orm';

import type { AnnouncementCondition } from '../../../domain/announcement/condition/announcement-condition';
import { Announcement, type AnnouncementFields } from '../../../domain/announcement/entity/announcement';
import type { AnnouncementRepository } from '../../../domain/announcement/repository/announcement-repository';
import { announcements } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, hasColumnConditions } from '../condition-where';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';
import { updateWithVersion } from '../optimistic-lock';

/**
 * 日時での状態の WHERE を返します。
 *
 * @param status - 状態
 * @param at - 状態を決める日時
 * @returns WHERE の式
 */
function statusWhere(status: AnnouncementStatus, at: Date) {
  const start = announcements.publishStartAt;
  const end = announcements.publishEndAt;
  switch (status) {
    case 'draft':
      return isNull(start);
    case 'scheduled':
      return gt(start, at);
    case 'ended':
      return and(lte(start, at), isNotNull(end), lte(end, at));
    case 'published':
      return and(lte(start, at), or(isNull(end), gt(end, at)));
  }
}

/**
 * 条件の WHERE を返します（条件が無ければ undefined）。
 *
 * @param condition - 検索条件
 * @returns WHERE の式
 */
const whereOf = (condition: AnnouncementCondition) =>
  and(
    hasColumnConditions(announcements, condition) ? conditionWhere(announcements, condition) : undefined,
    condition.status === null || condition.at === null ? undefined : statusWhere(condition.status, condition.at),
  );

/**
 * 行からエンティティを作ります（本文の JSON は、保存のときに確かめた形とみなす）。
 *
 * @param row - 行
 * @returns お知らせ
 */
const toEntity = (row: typeof announcements.$inferSelect) =>
  new Announcement({ ...row, body: row.body as AnnouncementFields['body'] });

/**
 * お知らせ（announcements）の Drizzle の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleAnnouncementRepository implements AnnouncementRepository {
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

  /** {@inheritDoc AnnouncementRepository.findById} */
  async findById(condition: AnnouncementCondition): Promise<Announcement | null> {
    const [row] = await this.db.select().from(announcements).where(whereOf(condition)).limit(1);
    return row ? toEntity(row) : null;
  }

  /** {@inheritDoc AnnouncementRepository.findByCondition} */
  async findByCondition(condition: AnnouncementCondition): Promise<Announcement[]> {
    const query = this.db
      .select()
      .from(announcements)
      .where(whereOf(condition))
      .orderBy(
        desc(condition.order === 'published' ? announcements.publishStartAt : announcements.updatedAt),
        desc(announcements.id),
      );
    const rows =
      condition.limit === null
        ? await query
        : await query.limit(condition.limit).offset((Math.max(condition.page ?? 1, 1) - 1) * condition.limit);
    return rows.map(toEntity);
  }

  /** {@inheritDoc AnnouncementRepository.countByCondition} */
  async countByCondition(condition: AnnouncementCondition): Promise<number> {
    const [row] = await this.db.select({ total: count() }).from(announcements).where(whereOf(condition));
    return row?.total ?? 0;
  }

  /** {@inheritDoc AnnouncementRepository.create} */
  async create(announcement: Announcement): Promise<Announcement> {
    const [result] = await this.db.insert(announcements).values(columnValues(announcements, announcement));
    return new Announcement({ ...announcement, id: result.insertId });
  }

  /** {@inheritDoc AnnouncementRepository.update} */
  async update(announcement: Announcement, version: number): Promise<void> {
    // 登録した人・日時は変えない、version・updatedAt は updateWithVersion が入れる
    await updateWithVersion(this.db, announcements, {
      where: eq(announcements.id, announcement.requiredId),
      version,
      set: columnValues(announcements, announcement, ['id', 'createdStaffId', 'createdAt', 'version', 'updatedAt']),
    });
  }
}
