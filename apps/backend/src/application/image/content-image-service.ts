/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

import { AnnouncementCondition } from '../../domain/announcement/condition/announcement-condition';
import type { AnnouncementRepository } from '../../domain/announcement/repository/announcement-repository';
import {
  adminUploadImageKey,
  contentImageKey,
  isAdminUploadKey,
  isContentImageKey,
  isUploadContentType,
  mapRichTextImages,
  publicContentImageKey,
  type RichTextImageAttrs,
  richTextImageKeys,
} from '../../domain/image';
import type { ImageSanitizer } from '../../domain/image/gateway/image-sanitizer';
import type { ImageStorage } from '../../domain/image/gateway/image-storage';
import type { ImageUrlSigner } from '../../domain/image/gateway/image-url-signer';
import { InvalidImageError } from '../../domain/image/gateway/invalid-image-error';
import type { PublicImageUrlBuilder } from '../../domain/image/gateway/public-image-url-builder';
import { UploadVo } from '../../domain/image/valueobject/upload-vo';
import { PolicyVersionCondition } from '../../domain/policy/condition/policy-version-condition';
import type { PolicyVersionRepository } from '../../domain/policy/repository/policy-version-repository';
import { BusinessRuleError } from '../../errors/business-rule-error';
import { ValidationError } from '../../errors/validation-error';
import { UPLOAD_LIMITS } from './image-service';

type RichText = components['schemas']['RichText'];

/** 管理サイトに見せる署名付き URL の有効期限。 */
const ADMIN_URL_EXPIRES_IN_SECONDS = 30 * 60;

/** コンテンツの本文の画像の Service の依存。 */
export type ContentImageServiceDeps = {
  storage: ImageStorage;
  sanitizer: ImageSanitizer;
  createId: () => string;
  urlSigner: ImageUrlSigner;
  publicUrls: PublicImageUrlBuilder;
  /** 下書きに戻したとき、ほかで使っている画像を確かめる。 */
  announcements: AnnouncementRepository;
  policyVersions: PolicyVersionRepository;
};

/**
 * コンテンツ（お知らせ・利用規約・プライバシーポリシー）の本文の画像の Service クラスです。
 * 一時領域へのアップロード・非公開の保存領域への保存・公開の場所への写しを扱います。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ContentImageService {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存
   */
  constructor(private readonly deps: ContentImageServiceDeps) {}

  /**
   * 一時領域へアップロードする署名付き URL（POST）を、画像の枚数分発行します。
   *
   * @param contentTypes - 画像の形式
   * @returns アップロードの受け付け
   * @throws ValidationError 受け付けない形式・枚数が多すぎるとき
   */
  async createUploads(contentTypes: readonly string[]): Promise<UploadVo[]> {
    if (contentTypes.length > UPLOAD_LIMITS.maxFiles) {
      throw new ValidationError([{ field: 'files', code: 'out_of_range' }]);
    }
    const invalid = contentTypes.flatMap((type, index) =>
      isUploadContentType(type) ? [] : [{ field: `files[${index}].content_type`, code: 'invalid_value' }],
    );
    if (invalid.length > 0) throw new ValidationError(invalid);
    return Promise.all(
      contentTypes.map(async (contentType) => {
        const key = adminUploadImageKey(this.deps.createId());
        const post = await this.deps.storage.createUploadPost(key, {
          contentType,
          maxBytes: UPLOAD_LIMITS.maxBytes,
          expiresInSeconds: UPLOAD_LIMITS.expiresInSeconds,
        });
        return new UploadVo(key, post.url, post.fields, post.expiresAt);
      }),
    );
  }

  /**
   * 本文の画像を非公開の保存領域に置いてから、本文を保存します。
   * 一時領域の画像は、EXIF を除いて形式を確かめてから保存領域に移し、本文の key を書き換えます。
   * 表示用の src は捨てます。
   * 画像の保存・本文の保存に失敗したら、保存領域に移した画像を消します。
   *
   * @param body - 保存する本文
   * @param save - 保存領域の key にした本文を保存する処理
   * @returns 保存の結果
   * @throws BusinessRuleError 画像が無い（期限切れ・保存していない key）・受け付けられないとき（image_not_found）
   */
  async storing<T>(body: RichText, save: (stored: RichText) => Promise<T>): Promise<T> {
    const created: string[] = [];
    try {
      return await save(await this.store(body, created));
    } catch (error) {
      // 後始末に失敗しても、元のエラーを返す
      if (created.length > 0) await this.deps.storage.delete(created).catch(() => undefined);
      throw error;
    }
  }

  /**
   * 本文の画像を、非公開の保存領域に置きます。
   *
   * @param body - 保存する本文
   * @param created - 保存領域に新しく置いた画像のキー（後始末のために足していく）
   * @returns 保存領域の key にした本文
   * @throws BusinessRuleError 画像が無い・受け付けられないとき（image_not_found）
   */
  private store(body: RichText, created: string[]): Promise<RichText> {
    return mapRichTextImages(body, async ({ key, alt, title }) => {
      if (key !== undefined && isContentImageKey(key)) {
        if (!(await this.deps.storage.exists(key))) throw new BusinessRuleError('image_not_found');
        return { key, alt: alt ?? null, title: title ?? null };
      }
      if (key === undefined || !isAdminUploadKey(key)) throw new BusinessRuleError('image_not_found');
      const image = await this.loadUploaded(key);
      const saved = contentImageKey(this.deps.createId());
      created.push(saved);
      await this.deps.storage.write(saved, image, 'image/jpeg');
      return { key: saved, alt: alt ?? null, title: title ?? null };
    });
  }

  /**
   * 一時領域の画像を、EXIF を除いて形式を確かめてから読みます。
   *
   * @param key - 一時領域のキー
   * @returns EXIF を除いた JPEG
   * @throws BusinessRuleError 画像が無い・受け付けられないとき（image_not_found）
   */
  private async loadUploaded(key: string): Promise<Uint8Array> {
    const image = await this.deps.storage.read(key);
    if (!image) throw new BusinessRuleError('image_not_found');
    try {
      return this.deps.sanitizer.sanitize(image);
    } catch (error) {
      if (error instanceof InvalidImageError) throw new BusinessRuleError('image_not_found', error.message);
      throw error;
    }
  }

  /**
   * 管理サイトに返す本文にします（画像に、短い期限の署名付き URL を付ける）。
   *
   * @param body - 保存した本文
   * @returns 表示用の src を付けた本文
   */
  forAdmin(body: RichText): Promise<RichText> {
    return mapRichTextImages(body, async (attrs) =>
      attrs.key === undefined
        ? attrs
        : { ...attrs, src: await this.deps.urlSigner.sign(attrs.key, ADMIN_URL_EXPIRES_IN_SECONDS) },
    );
  }

  /**
   * 公開中のコンテンツの本文にします。
   * 画像を公開の場所に写し（写してあれば、そのまま）、保存領域の key の代わりに公開の URL を付けます。
   * 公開中でない本文には使いません（下書き・公開前の画像は公開しない）。
   *
   * @param body - 公開中のコンテンツの本文
   * @returns 公開の URL にした本文
   */
  forPublic(body: RichText): Promise<RichText> {
    return mapRichTextImages(body, async ({ key, alt, title }): Promise<RichTextImageAttrs> => {
      if (key === undefined) return { alt: alt ?? null, title: title ?? null };
      const publicKey = publicContentImageKey(key);
      if (!(await this.deps.storage.exists(publicKey))) {
        const image = await this.deps.storage.read(key);
        if (image) await this.deps.storage.write(publicKey, image, 'image/jpeg');
      }
      return { src: await this.deps.publicUrls.url(publicKey), alt: alt ?? null, title: title ?? null };
    });
  }

  /**
   * お知らせを更新したとき、公開しない画像の写しを公開の場所から消します（写していなければ何もしません）。
   * 更新の後も公開する本文に残る画像と、ほかの公開中・公開終了のお知らせ、公開した利用規約・プライバシーポリシーで使っている画像は残します。
   *
   * @param before - 更新の前の本文
   * @param after - 更新の後も公開する本文（下書き・公開予定に戻したときは null）
   * @param announcementId - 更新したお知らせの ID
   * @param now - 現在の日時
   */
  async withdraw(before: RichText, after: RichText | null, announcementId: number, now: Date): Promise<void> {
    const kept = new Set(after === null ? [] : richTextImageKeys(after));
    const keys = richTextImageKeys(before).filter((key) => !kept.has(key));
    if (keys.length === 0) return;
    const [announcements, terms, privacy] = await Promise.all([
      this.deps.announcements.findByCondition(new AnnouncementCondition()),
      this.deps.policyVersions.findByCondition(new PolicyVersionCondition({ kind: 'terms' })),
      this.deps.policyVersions.findByCondition(new PolicyVersionCondition({ kind: 'privacy' })),
    ]);
    const bodies = [
      ...announcements
        .filter((other) => other.id !== announcementId && ['published', 'ended'].includes(other.statusAt(now)))
        .map((other) => other.body),
      ...[...terms, ...privacy].filter((version) => !version.isDraft).map((version) => version.body),
    ];
    const inUse = new Set(bodies.flatMap((other) => richTextImageKeys(other)));
    const unused = keys.filter((key) => !inUse.has(key));
    if (unused.length > 0) await this.deps.storage.delete(unused.map((key) => publicContentImageKey(key)));
  }
}
