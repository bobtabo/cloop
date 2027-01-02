/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type FieldError, validateRichText } from '@cloop/api';
import { AnnouncementStatus } from '@cloop/shared';

import { StaffCondition } from '../../domain/admin/condition/staff-condition';
import type { StaffRepository } from '../../domain/admin/repository/staff-repository';
import { AnnouncementCondition } from '../../domain/announcement/condition/announcement-condition';
import { AnnouncementRevisionCondition } from '../../domain/announcement/condition/announcement-revision-condition';
import type { Announcement, AnnouncementContent } from '../../domain/announcement/entity/announcement';
import type { AnnouncementRevision } from '../../domain/announcement/entity/announcement-revision';
import type { AnnouncementRepository } from '../../domain/announcement/repository/announcement-repository';
import type { AnnouncementRevisionRepository } from '../../domain/announcement/repository/announcement-revision-repository';
import { AdminAnnouncementVo } from '../../domain/announcement/valueobject/admin-announcement-vo';
import { AnnouncementRevisionVo } from '../../domain/announcement/valueobject/announcement-revision-vo';
import { PublishedAnnouncementVo } from '../../domain/announcement/valueobject/published-announcement-vo';
import { NotFoundError } from '../../errors/not-found-error';
import { ValidationError } from '../../errors/validation-error';
import type { Logger } from '../../support/logging/logger';
import type { AnnouncementAddDto } from './dto/announcement-add-dto';

/** お知らせの Service の依存。 */
export type AnnouncementServiceDeps = {
  announcements: AnnouncementRepository;
  announcementRevisions: AnnouncementRevisionRepository;
  /** 更新した管理サイトのアカウント（名前を出す）。 */
  accounts: StaffRepository;
  now: () => Date;
  logger: Logger;
};

/**
 * 日時が、前と同じ値かを返します。
 *
 * @param value - 新しい日時
 * @param current - 前の日時
 * @returns 同じなら true
 */
const sameTime = (value: Date, current: Date | null | undefined) => current?.getTime() === value.getTime();

/**
 * お知らせ（登録・更新・改定履歴）の Service クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class AnnouncementService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: AnnouncementServiceDeps) {}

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
   * 入力を確かめ、お知らせの内容にします。
   * 公開開始日時を省略して公開すると、前の公開開始日時（無ければ今）にします。
   * 過去の日時は、前と同じ値のときだけ受け付けます（公開中のお知らせを直すとき）。
   *
   * @param dto - 入力の DTO
   * @param current - 更新する前のお知らせ（登録のときは null）
   * @param now - 現在の日時
   * @returns お知らせの内容
   * @throws ValidationError 本文に使えない要素がある・日時が過去・公開終了日時が公開開始日時より後でないとき
   */
  contentOf(dto: AnnouncementAddDto, current: Announcement | null, now: Date): AnnouncementContent {
    const errors: FieldError[] = validateRichText(dto.body, 'body');
    const body = dto.body as AnnouncementContent['body'];
    if (!dto.publish) {
      if (errors.length > 0) throw new ValidationError(errors);
      return { title: dto.title, body, publishStartAt: null, publishEndAt: null };
    }
    const startAt = dto.publishStartAt === null ? (current?.publishStartAt ?? now) : new Date(dto.publishStartAt);
    const endAt = dto.publishEndAt === null ? null : new Date(dto.publishEndAt);
    if (startAt.getTime() < now.getTime() && !sameTime(startAt, current?.publishStartAt)) {
      errors.push({ field: 'publish_start_at', code: 'out_of_range' });
    }
    const endTooEarly =
      endAt !== null && (endAt <= startAt || (endAt <= now && !sameTime(endAt, current?.publishEndAt)));
    if (endTooEarly) errors.push({ field: 'publish_end_at', code: 'out_of_range' });
    if (errors.length > 0) throw new ValidationError(errors);
    return { title: dto.title, body, publishStartAt: startAt, publishEndAt: endAt };
  }

  /**
   * お知らせを返します。
   *
   * @param id - お知らせの ID
   * @returns お知らせ
   * @throws NotFoundError お知らせが無いとき
   */
  async findById(id: number): Promise<Announcement> {
    const announcement = await this.deps.announcements.findById(new AnnouncementCondition({ id }));
    if (announcement === null) throw new NotFoundError();
    return announcement;
  }

  /**
   * 条件に合うお知らせの 1 ページと全件数を返します。
   *
   * @param condition - 検索条件（`limit`・`page` を含む）
   * @returns そのページのお知らせと全件数
   */
  async list(condition: AnnouncementCondition): Promise<{ announcements: Announcement[]; total: number }> {
    const [announcements, total] = await Promise.all([
      this.deps.announcements.findByCondition(condition),
      this.deps.announcements.countByCondition(condition),
    ]);
    return { announcements, total };
  }

  /**
   * 公開の状態ごとの件数を返します。
   *
   * @param at - 状態を決める日時
   * @returns 状態ごとの件数（`all` はすべて）
   */
  async counts(at: Date): Promise<Record<'all' | AnnouncementStatus, number>> {
    const repository = this.deps.announcements;
    const [all, ...byStatus] = await Promise.all([
      repository.countByCondition(new AnnouncementCondition()),
      ...AnnouncementStatus.codes.map((status) =>
        repository.countByCondition(new AnnouncementCondition({ status, at })),
      ),
    ]);
    const entries = AnnouncementStatus.codes.map((status, index) => [status, byStatus[index] ?? 0]);
    return { all: all ?? 0, ...Object.fromEntries(entries) } as Record<'all' | AnnouncementStatus, number>;
  }

  /**
   * お知らせを登録し、第 1 版を改定履歴に残します（トランザクションの中で呼びます）。
   *
   * @param announcement - 登録するお知らせ
   * @returns ID の入ったお知らせ
   */
  async create(announcement: Announcement): Promise<Announcement> {
    const created = await this.deps.announcements.create(announcement);
    await this.deps.announcementRevisions.create(created.toRevision());
    return created;
  }

  /**
   * 版を上げたお知らせを保存し、その版を改定履歴に残します（トランザクションの中で呼びます）。
   *
   * @param announcement - 版を上げたお知らせ
   * @param version - 読んだときのバージョン
   * @throws ConflictError バージョンが違うとき（version_conflict）
   */
  async save(announcement: Announcement, version: number): Promise<void> {
    await this.deps.announcements.update(announcement, version);
    await this.deps.announcementRevisions.create(announcement.toRevision());
  }

  /**
   * お知らせの改定履歴を、版の新しい順に返します。
   *
   * @param announcementId - お知らせの ID
   * @returns 改定履歴
   */
  revisions(announcementId: number): Promise<AnnouncementRevision[]> {
    return this.deps.announcementRevisions.findByCondition(new AnnouncementRevisionCondition({ announcementId }));
  }

  /**
   * アカウントの ID と名前の対応を返します（削除したアカウントも含む）。
   *
   * @param ids - アカウントの ID
   * @returns ID と名前の対応
   */
  private async names(ids: readonly number[]): Promise<Map<number, string>> {
    if (ids.length === 0) return new Map();
    const accounts = await this.deps.accounts.findByCondition(new StaffCondition({ ids: [...new Set(ids)] }));
    return new Map(accounts.map((account) => [account.requiredId, account.displayName]));
  }

  /**
   * 管理サイトに出す値オブジェクトを作ります（最後に更新した人の名前つき）。
   *
   * @param announcements - お知らせ
   * @param now - 現在の日時
   * @returns 値オブジェクトの一覧
   */
  async toVos(announcements: readonly Announcement[], now: Date): Promise<AdminAnnouncementVo[]> {
    const names = await this.names(announcements.map((announcement) => announcement.updatedStaffId));
    return announcements.map((announcement) =>
      AdminAnnouncementVo.of(announcement, now, names.get(announcement.updatedStaffId) ?? ''),
    );
  }

  /**
   * 公開中のお知らせの値オブジェクトを作ります（スマホアプリの利用者向け、更新した人などは出さない）。
   *
   * @param announcement - 公開中のお知らせ
   * @returns 値オブジェクト
   * @throws Error 下書きのとき（呼び出しの誤り）
   */
  toPublishedVo(announcement: Announcement): PublishedAnnouncementVo {
    if (announcement.publishStartAt === null) throw new Error('下書きのお知らせです');
    return new PublishedAnnouncementVo({
      ...announcement,
      id: announcement.requiredId,
      publishStartAt: announcement.publishStartAt,
    });
  }

  /**
   * 改定履歴の値オブジェクトを作ります（保存した人の名前つき）。
   *
   * @param revisions - 改定履歴
   * @returns 値オブジェクトの一覧
   */
  async toRevisionVos(revisions: readonly AnnouncementRevision[]): Promise<AnnouncementRevisionVo[]> {
    const names = await this.names(revisions.map((revision) => revision.staffId));
    return revisions.map(
      (revision) =>
        new AnnouncementRevisionVo({
          ...revision,
          updatedBy: names.get(revision.staffId) ?? '',
          updatedAt: revision.createdAt,
        }),
    );
  }
}
