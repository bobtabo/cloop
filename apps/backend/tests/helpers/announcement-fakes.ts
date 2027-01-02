/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { AnnouncementCondition } from '../../src/domain/announcement/condition/announcement-condition';
import type { AnnouncementRevisionCondition } from '../../src/domain/announcement/condition/announcement-revision-condition';
import { Announcement } from '../../src/domain/announcement/entity/announcement';
import { AnnouncementRevision } from '../../src/domain/announcement/entity/announcement-revision';
import type { AnnouncementRepository } from '../../src/domain/announcement/repository/announcement-repository';
import type { AnnouncementRevisionRepository } from '../../src/domain/announcement/repository/announcement-revision-repository';
import { ConflictError } from '../../src/errors/conflict-error';
import { NotFoundError } from '../../src/errors/not-found-error';

// お知らせをメモリに持つ偽物（状態の絞り込みはエンティティの判定を使う）
export class MemoryAnnouncementRepository implements AnnouncementRepository {
  readonly rows: Announcement[] = [];

  private matches(condition: AnnouncementCondition): Announcement[] {
    return this.rows
      .filter((row) => condition.id === null || row.id === condition.id)
      .filter(
        (row) => condition.status === null || condition.at === null || row.statusAt(condition.at) === condition.status,
      )
      .sort((a, b) => {
        const key = (row: Announcement) =>
          (condition.order === 'published' ? row.publishStartAt : row.updatedAt)?.getTime() ?? 0;
        return key(b) - key(a) || (b.id ?? 0) - (a.id ?? 0);
      })
      .map((row) => new Announcement({ ...row }));
  }

  findById(condition: AnnouncementCondition): Promise<Announcement | null> {
    return Promise.resolve(this.matches(condition)[0] ?? null);
  }

  findByCondition(condition: AnnouncementCondition): Promise<Announcement[]> {
    const rows = this.matches(condition);
    if (condition.limit === null) return Promise.resolve(rows);
    const start = ((condition.page ?? 1) - 1) * condition.limit;
    return Promise.resolve(rows.slice(start, start + condition.limit));
  }

  countByCondition(condition: AnnouncementCondition): Promise<number> {
    return Promise.resolve(this.matches(condition).length);
  }

  create(announcement: Announcement): Promise<Announcement> {
    const created = new Announcement({ ...announcement, id: this.rows.length + 1 });
    this.rows.push(created);
    return Promise.resolve(new Announcement({ ...created }));
  }

  update(announcement: Announcement, version: number): Promise<void> {
    const index = this.rows.findIndex((row) => row.id === announcement.id);
    if (index < 0) return Promise.reject(new NotFoundError());
    if (this.rows[index]!.version !== version) return Promise.reject(new ConflictError('version_conflict'));
    this.rows[index] = new Announcement({ ...announcement, version: version + 1 });
    return Promise.resolve();
  }
}

// お知らせの改定履歴をメモリに持つ偽物
export class MemoryAnnouncementRevisionRepository implements AnnouncementRevisionRepository {
  readonly rows: AnnouncementRevision[] = [];

  findByCondition(condition: AnnouncementRevisionCondition): Promise<AnnouncementRevision[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => condition.announcementId === null || row.announcementId === condition.announcementId)
        .sort((a, b) => b.revision - a.revision)
        .map((row) => new AnnouncementRevision({ ...row })),
    );
  }

  create(revision: AnnouncementRevision): Promise<void> {
    if (this.rows.some((row) => row.announcementId === revision.announcementId && row.revision === revision.revision)) {
      return Promise.reject(new Error('版が重なっています'));
    }
    this.rows.push(new AnnouncementRevision({ ...revision, id: this.rows.length + 1 }));
    return Promise.resolve();
  }
}
