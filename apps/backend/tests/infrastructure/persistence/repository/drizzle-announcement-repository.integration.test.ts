/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { Staff } from '../../../../src/domain/admin/entity/staff';
import { AnnouncementCondition } from '../../../../src/domain/announcement/condition/announcement-condition';
import { AnnouncementRevisionCondition } from '../../../../src/domain/announcement/condition/announcement-revision-condition';
import { Announcement } from '../../../../src/domain/announcement/entity/announcement';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleAnnouncementRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-announcement-repository';
import { DrizzleAnnouncementRevisionRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-announcement-revision-repository';
import { DrizzleStaffRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-staff-repository';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';

const database = connectTestDatabase();
const transactions = new DrizzleTransactionRunner(database.db);
const staffs = new DrizzleStaffRepository(transactions);
const announcements = new DrizzleAnnouncementRepository(transactions);
const revisions = new DrizzleAnnouncementRevisionRepository(transactions);

afterAll(() => database.close());
beforeEach(() => truncateAll(database.pool));

const at = (hour: number) => new Date(Date.UTC(2026, 11, 26, hour));
const body = (text: string) => ({
  type: 'doc' as const,
  content: [{ type: 'paragraph', content: [{ type: 'text', text, marks: [{ type: 'bold' }] }] }],
});

describe('お知らせのリポジトリ（announcements・announcement_revisions）', () => {
  it('登録し、状態で絞り、更新の新しい順にページで返す。本文の JSON はそのまま戻る', async () => {
    const staff = await staffs.create(
      Staff.register(
        { googleUserId: 'google-ope', email: 'ope@example.test', name: null, avatarUrl: null },
        'ope@example.test',
        at(0),
      ),
    );
    const create = (title: string, start: number | null, end: number | null, created: number) =>
      announcements.create(
        Announcement.create(
          {
            title,
            body: body(title),
            publishStartAt: start === null ? null : at(start),
            publishEndAt: end === null ? null : at(end),
          },
          staff.requiredId,
          at(created),
        ),
      );
    const draft = await create('下書き', null, null, 1);
    const ended = await create('公開終了', 1, 3, 2);
    const published = await create('公開中', 2, null, 3);
    const scheduled = await create('公開予定', 9, null, 4);

    const ids = async (condition: AnnouncementCondition) =>
      (await announcements.findByCondition(condition)).map((row) => row.id);
    expect(await ids(new AnnouncementCondition({ status: 'draft', at: at(5) }))).toEqual([draft.id]);
    expect(await ids(new AnnouncementCondition({ status: 'ended', at: at(5) }))).toEqual([ended.id]);
    expect(await ids(new AnnouncementCondition({ status: 'published', at: at(5) }))).toEqual([published.id]);
    expect(await ids(new AnnouncementCondition({ status: 'scheduled', at: at(5) }))).toEqual([scheduled.id]);
    expect(await ids(new AnnouncementCondition({ limit: 2, page: 2 }))).toEqual([ended.id, draft.id]);
    expect(await announcements.countByCondition(new AnnouncementCondition({ limit: 2 }))).toBe(4);
    expect(await ids(new AnnouncementCondition({ status: 'published', at: at(1), order: 'published' }))).toEqual([
      ended.id,
    ]);
    expect(await ids(new AnnouncementCondition({ order: 'published', limit: 3 }))).toEqual([
      scheduled.id,
      published.id,
      ended.id,
    ]);
    const found = await announcements.findById(new AnnouncementCondition({ id: published.id }));
    expect(found?.body).toEqual(body('公開中'));
    expect(found?.statusAt(at(5))).toBe('published');
  });

  it('バージョンが合えば更新して版を残し、合わなければ version_conflict', async () => {
    const staff = await staffs.create(
      Staff.register(
        { googleUserId: 'google-ope', email: 'ope@example.test', name: null, avatarUrl: null },
        'ope@example.test',
        at(0),
      ),
    );
    const created = await announcements.create(
      Announcement.create(
        { title: '第 1 版', body: body('a'), publishStartAt: null, publishEndAt: null },
        staff.requiredId,
        at(1),
      ),
    );
    await revisions.create(created.toRevision());
    created.revise(
      { title: '第 2 版', body: body('b'), publishStartAt: at(2), publishEndAt: null },
      staff.requiredId,
      0,
      at(2),
    );
    await announcements.update(created, 0);
    await revisions.create(created.toRevision());

    const found = await announcements.findById(new AnnouncementCondition({ id: created.id }));
    expect(found).toMatchObject({ title: '第 2 版', revision: 2, version: 1, createdAt: at(1) });
    await expect(announcements.update(created, 0)).rejects.toMatchObject({ code: 'version_conflict' });
    const history = await revisions.findByCondition(
      new AnnouncementRevisionCondition({ announcementId: created.requiredId }),
    );
    expect(history.map((row) => [row.revision, row.title])).toEqual([
      [2, '第 2 版'],
      [1, '第 1 版'],
    ]);
    expect(history[0]?.body).toEqual(body('b'));
  });
});
