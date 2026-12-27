/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type DateString, isDateString, isOnOrBeforeToday, type Region } from '@cloop/shared';

import { BusinessRuleError } from '../../errors/business-rule-error';
import { NotFoundError } from '../../errors/not-found-error';
import { ValidationError } from '../../errors/validation-error';
import type { ImageStorage } from '../../domain/image/gateway/image-storage';
import type { ImageUrlSigner } from '../../domain/image/gateway/image-url-signer';
import { ItemCondition } from '../../domain/item/condition/item-condition';
import { ItemImageCondition } from '../../domain/item/condition/item-image-condition';
import type { ItemImageRepository } from '../../domain/item/repository/item-image-repository';
import type { ItemRepository } from '../../domain/item/repository/item-repository';
import type { UserSettingRepository } from '../../domain/user/repository/user-setting-repository';
import { WearRecordCondition } from '../../domain/wear-record/condition/wear-record-condition';
import { WearRecordItemCondition } from '../../domain/wear-record/condition/wear-record-item-condition';
import type { WearRecord } from '../../domain/wear-record/entity/wear-record';
import { WearRecordItem, type WearRecordItemFields } from '../../domain/wear-record/entity/wear-record-item';
import type { WearRecordItemRepository } from '../../domain/wear-record/repository/wear-record-item-repository';
import type { WearRecordRepository } from '../../domain/wear-record/repository/wear-record-repository';
import { WearCalendarDayVo } from '../../domain/wear-record/valueobject/wear-calendar-day-vo';
import { WearRecordCursor } from '../../domain/wear-record/valueobject/wear-record-cursor';
import { WearRecordDetailVo } from '../../domain/wear-record/valueobject/wear-record-detail-vo';
import { WearRecordListVo } from '../../domain/wear-record/valueobject/wear-record-list-vo';
import { WornItemVo } from '../../domain/wear-record/valueobject/worn-item-vo';
import type { WeatherProvider } from '../../domain/weather/gateway/weather-provider';
import type { WeatherObservationVo } from '../../domain/weather/valueobject/weather-observation-vo';
import type { Cache } from '../../support/cache/cache';
import type { Logger } from '../../support/logging/logger';
import { WeatherService } from '../weather/weather-service';
import type { WearRecordListDto } from './dto/wear-record-list-dto';

/** 着用したアイテムの代表画像の署名付き URL の有効期限（秒）。 */
export const WEAR_RECORD_IMAGE_URL_EXPIRES_SECONDS = 60 * 60;

/** 記録する前の着用したアイテム（着用履歴 ID は登録してから入れる）。 */
export type WornItemSnapshot = Omit<WearRecordItemFields, 'wearRecordId'>;

/** 着用履歴の Service の部品。 */
export type WearRecordServiceDeps = {
  wearRecords: WearRecordRepository;
  wearRecordItems: WearRecordItemRepository;
  items: Pick<ItemRepository, 'findByCondition'>;
  itemImages: Pick<ItemImageRepository, 'findByCondition' | 'findRepresentatives'>;
  storage: Pick<ImageStorage, 'delete'>;
  weather: WeatherProvider;
  /** 使えなくても続けられるキャッシュ（気象の Service が使う）。 */
  cache: Cache;
  userSettings: Pick<UserSettingRepository, 'findById'>;
  imageUrlSigner: ImageUrlSigner;
  now: () => Date;
  logger: Logger;
};

/**
 * 着用履歴のユースケースに共通の処理をまとめる Service クラスです（#3・#32・#33）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class WearRecordService {
  private readonly weatherService: WeatherService;

  /**
   * コンストラクタです。
   *
   * @param deps - Repository・気象の取得・画像の保存先と署名・時計・ロガー
   */
  constructor(private readonly deps: WearRecordServiceDeps) {
    this.weatherService = new WeatherService(deps);
  }

  /**
   * 現在日時を返します。
   *
   * @returns 現在日時
   */
  now(): Date {
    return this.deps.now();
  }

  /**
   * 着用日が今日（日本時間）以前かを確かめます。
   *
   * @param wornOn - 着用日
   * @throws BusinessRuleError 今日より後のとき（date_out_of_range）
   */
  assertWornOn(wornOn: DateString): void {
    if (!isOnOrBeforeToday(wornOn, { now: this.deps.now })) {
      throw new BusinessRuleError('date_out_of_range', '着用日は今日以前に限ります');
    }
  }

  /**
   * 着用日の気象の観測値を取得します（取得できなかったときは null。登録・編集は続けます）。
   *
   * @param region - 活動地域
   * @param wornOn - 着用日
   * @returns 気象の観測値
   */
  observe(region: Region, wornOn: DateString): Promise<WeatherObservationVo | null> {
    return this.weatherService.observe(region, wornOn);
  }

  /**
   * 本人の着用履歴を取得します。
   *
   * @param userId - ユーザー ID
   * @param wearRecordId - 着用履歴 ID
   * @returns 着用履歴
   * @throws NotFoundError 無い・ほかのユーザーの着用履歴のとき
   */
  async findRecord(userId: number, wearRecordId: number): Promise<WearRecord> {
    const record = await this.deps.wearRecords.findById(new WearRecordCondition({ userId, id: wearRecordId }));
    if (!record) throw new NotFoundError();
    return record;
  }

  /**
   * 着用履歴の着用したアイテムを取得します。
   *
   * @param record - 着用履歴
   * @returns 着用したアイテム
   */
  findItems(record: WearRecord): Promise<WearRecordItem[]> {
    return this.deps.wearRecordItems.findByCondition(
      new WearRecordItemCondition({ userId: record.userId, wearRecordId: record.requiredId }),
    );
  }

  /**
   * 着用したアイテムを、記録する形（その時点のアイテム名・カテゴリー・代表画像）にします。
   *
   * すでに記録しているアイテムは、記録した時点の値のまま残します（論理削除済みでも残せます）。
   * 新しく足すアイテムは、本人の保有中のアイテムに限ります。
   *
   * 着用したアイテムを記録するトランザクションの、最初の処理として呼びます。最初に着用したアイテムの行を共有ロックで読み
   * （ロックする読み取りは、トランザクションの読み取りのスナップショットを作りません）、その後で記録済みのアイテムと代表画像を読みます。
   * こうすると、スナップショットはロックを取った後に作られ、アイテムの編集と順番に進みます
   * （アイテムの編集が先に確定したら新しい代表画像を記録し、こちらが先なら、アイテムの編集の後片付けがこの参照を見て画像を残します）。
   *
   * @param userId - ユーザー ID
   * @param itemIds - 着用したアイテム
   * @param record - 編集する着用履歴（登録のときは null）
   * @returns 記録する着用したアイテムと、編集前に記録していた着用したアイテム
   * @throws BusinessRuleError 新しく足すアイテムが、存在しない・ほかのユーザーの・論理削除済みのとき（invalid_item）
   */
  async snapshotItems(
    userId: number,
    itemIds: readonly number[],
    record: WearRecord | null,
  ): Promise<{ snapshots: WornItemSnapshot[]; recorded: WearRecordItem[] }> {
    const owned = await this.deps.items.findByCondition(
      new ItemCondition({ userId, ids: itemIds, limit: null, forShare: true }),
    );
    const recorded = record ? await this.findItems(record) : [];
    const recordedOf = new Map(recorded.map((item) => [item.itemId, item]));
    const addedIds = itemIds.filter((id) => !recordedOf.has(id));
    const ownedOf = new Map(owned.map((item) => [item.requiredId, item]));
    if (addedIds.some((id) => !ownedOf.has(id))) {
      throw new BusinessRuleError('invalid_item', '着用したアイテムに、保有中でないアイテムがあります');
    }
    const representatives = await this.deps.itemImages.findRepresentatives(
      new ItemImageCondition({ itemIds: addedIds }),
    );
    const imageOf = new Map(representatives.map((image) => [image.itemId, image.storageKey]));
    const snapshots = itemIds.map((itemId): WornItemSnapshot => {
      const kept = recordedOf.get(itemId);
      if (kept) {
        const { wearRecordId: _, ...snapshot } = kept;
        return snapshot;
      }
      const item = ownedOf.get(itemId)!;
      return {
        itemId,
        userId,
        itemName: item.name,
        itemCategory: item.category,
        itemImageKey: imageOf.get(itemId) ?? null,
      };
    });
    return { snapshots, recorded };
  }

  /**
   * 着用履歴の着用したアイテムを、渡したものに置き換えます（トランザクションの中で呼びます）。
   *
   * @param record - 登録済みの着用履歴
   * @param snapshots - 記録する着用したアイテム
   */
  async replaceItems(record: WearRecord, snapshots: readonly WornItemSnapshot[]): Promise<void> {
    const wearRecordId = record.requiredId;
    await this.deps.wearRecordItems.deleteByCondition(
      new WearRecordItemCondition({ userId: record.userId, wearRecordId }),
    );
    await this.deps.wearRecordItems.create(
      snapshots.map((snapshot) => new WearRecordItem({ ...snapshot, wearRecordId })),
    );
  }

  /**
   * 着用履歴を登録します（トランザクションの中で呼びます）。
   *
   * @param record - 未登録の着用履歴
   * @returns ID を入れた着用履歴
   */
  createRecord(record: WearRecord): Promise<WearRecord> {
    return this.deps.wearRecords.create(record);
  }

  /**
   * 着用履歴を保存します（楽観排他ロック）。
   *
   * @param record - 着用履歴
   * @param version - 更新前のバージョン
   * @throws NotFoundError 本人の着用履歴が無いとき
   * @throws ConflictError version が違うとき
   */
  updateRecord(record: WearRecord, version: number): Promise<void> {
    return this.deps.wearRecords.update(record, version);
  }

  /**
   * 着用履歴を物理削除します（楽観排他ロック。着用したアイテムも消えます）。
   *
   * @param record - 着用履歴
   * @param version - 削除前のバージョン
   * @throws NotFoundError 本人の着用履歴が無いとき
   * @throws ConflictError version が違うとき
   */
  deleteRecord(record: WearRecord, version: number): Promise<void> {
    return this.deps.wearRecords.delete(record, version);
  }

  /**
   * 着用履歴からもアイテムからも参照されなくなった画像を、保存先から消します（失敗してもログを残して続けます）。
   *
   * アイテムから外した画像は、着用履歴から参照されている間は残しています。着用履歴を消した・アイテムを外したときに、ここで消します。
   *
   * @param userId - ユーザー ID
   * @param keys - 参照されなくなったかもしれない画像のキー
   */
  async deleteUnreferencedImages(userId: number, keys: readonly string[]): Promise<void> {
    const candidates = [...new Set(keys)];
    if (candidates.length === 0) return;
    try {
      const [byRecords, byItems] = await Promise.all([
        this.deps.wearRecordItems.findReferencedImageKeys(
          new WearRecordItemCondition({ userId, itemImageKeys: candidates }),
        ),
        this.deps.itemImages.findByCondition(new ItemImageCondition({ storageKeys: candidates })),
      ]);
      const referenced = new Set([...byRecords, ...byItems.map((image) => image.storageKey)]);
      const unreferenced = candidates.filter((key) => !referenced.has(key));
      if (unreferenced.length > 0) await this.deps.storage.delete(unreferenced);
    } catch (error) {
      this.deps.logger.warn('wear_record_image_delete_failed', { count: candidates.length, error });
    }
  }

  /**
   * 一覧の入力を検索条件にします（次のページの有無を見るため、1 件多く読みます）。
   *
   * @param dto - 一覧の入力
   * @returns 検索条件
   * @throws ValidationError カーソルが読めない・並び順の向きが違うとき
   */
  toCondition(dto: WearRecordListDto): WearRecordCondition {
    const after = dto.cursor === null ? null : WearRecordCursor.decode(dto.cursor, dto.sortType);
    if (dto.cursor !== null && after === null) {
      throw new ValidationError([{ field: 'cursor', code: 'invalid_format' }]);
    }
    return new WearRecordCondition({
      userId: dto.userId,
      wornOnFrom: dto.wornOnFrom,
      wornOnTo: dto.wornOnTo,
      scenes: dto.scenes.length > 0 ? dto.scenes : null,
      itemIds: dto.itemIds.length > 0 ? dto.itemIds : null,
      sortType: dto.sortType,
      limit: dto.limit + 1,
      after,
    });
  }

  /**
   * 着用履歴を検索します。
   *
   * @param condition - 検索条件
   * @returns 着用履歴
   */
  findRecords(condition: WearRecordCondition): Promise<WearRecord[]> {
    return this.deps.wearRecords.findByCondition(condition);
  }

  /**
   * 読んだ行を、一覧の 1 ページにします。
   *
   * @param rows - 読んだ行（1 ページの件数より 1 件多く読んだもの）
   * @param condition - 検索条件
   * @returns 一覧の 1 ページ
   */
  async toListVo(rows: readonly WearRecord[], condition: WearRecordCondition): Promise<WearRecordListVo> {
    const size = condition.limit === null ? rows.length : condition.limit - 1;
    const page = rows.slice(0, size);
    const last = rows.length > size ? page.at(-1) : undefined;
    const next = last ? new WearRecordCursor(condition.sortType, last.wornOn, last.requiredId).encode() : null;
    return new WearRecordListVo(await this.toDetailVos(page), next);
  }

  /**
   * 月の着用履歴を、日ごとにまとめます（着用履歴のある日だけ。日付の昇順、同じ日は登録順）。
   *
   * @param userId - ユーザー ID
   * @param month - 対象の月（YYYY-MM）
   * @returns 日ごとの着用履歴
   * @throws ValidationError 月が正しくないとき
   */
  async calendar(userId: number, month: string): Promise<WearCalendarDayVo[]> {
    const first = `${month}-01`;
    if (!isDateString(first)) {
      throw new ValidationError([{ field: 'month', code: 'invalid_format' }]);
    }
    const [year, monthNumber] = month.split('-').map(Number) as [number, number];
    const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const records = await this.findRecords(
      new WearRecordCondition({
        userId,
        wornOnFrom: first,
        wornOnTo: `${month}-${String(lastDay).padStart(2, '0')}`,
        sortType: 'asc',
      }),
    );
    const itemsOf = await this.wornItemsOf(userId, records);
    const days = new Map<DateString, { id: number; items: readonly WornItemVo[] }[]>();
    for (const record of records) {
      const day = days.get(record.wornOn) ?? [];
      day.push({ id: record.requiredId, items: itemsOf.get(record.requiredId) ?? [] });
      days.set(record.wornOn, day);
    }
    return [...days].map(([date, dayRecords]) => new WearCalendarDayVo(date, dayRecords));
  }

  /**
   * 着用履歴を、応答の形（着用したアイテムの署名付き URL・論理削除済みか、気象の観測値）にします。
   *
   * @param record - 着用履歴
   * @returns 着用履歴の値オブジェクト
   */
  async toDetailVo(record: WearRecord): Promise<WearRecordDetailVo> {
    const [vo] = await this.toDetailVos([record]);
    return vo!;
  }

  /**
   * 着用履歴をまとめて応答の形にします（着用したアイテム・アイテムの状態・署名は、まとめて取得します）。
   *
   * @param records - 着用履歴
   * @returns 着用履歴の値オブジェクト
   */
  private async toDetailVos(records: readonly WearRecord[]): Promise<WearRecordDetailVo[]> {
    if (records.length === 0) return [];
    const itemsOf = await this.wornItemsOf(records[0]!.userId, records);
    return records.map(
      (record) =>
        new WearRecordDetailVo({
          ...record,
          id: record.requiredId,
          items: itemsOf.get(record.requiredId) ?? [],
          weather: {
            weatherCondition: record.weatherCondition,
            highCelsius: record.highCelsius,
            lowCelsius: record.lowCelsius,
            precipitationMm: record.precipitationMm,
            humidityPercent: record.humidityPercent,
            windSpeedMps: record.windSpeedMps,
            observedAt: record.weatherObservedAt,
          },
        }),
    );
  }

  /**
   * 着用履歴ごとの着用したアイテムを、応答の形にします（アイテム ID の順。同じ画像は 1 回だけ署名します）。
   *
   * @param userId - ユーザー ID
   * @param records - 着用履歴
   * @returns 着用履歴 ID → 着用したアイテム
   */
  private async wornItemsOf(
    userId: number,
    records: readonly WearRecord[],
  ): Promise<Map<number, readonly WornItemVo[]>> {
    const worn = await this.deps.wearRecordItems.findByCondition(
      new WearRecordItemCondition({ userId, wearRecordIds: records.map((record) => record.requiredId) }),
    );
    const itemIds = [...new Set(worn.map((item) => item.itemId))];
    const active = await this.deps.items.findByCondition(new ItemCondition({ userId, ids: itemIds, limit: null }));
    const activeIds = new Set(active.map((item) => item.requiredId));
    const urls = new Map<string, Promise<string>>();
    const sign = (key: string) => {
      if (!urls.has(key)) urls.set(key, this.deps.imageUrlSigner.sign(key, WEAR_RECORD_IMAGE_URL_EXPIRES_SECONDS));
      return urls.get(key)!;
    };
    // 並びは DB によらず、アイテム ID の順にする
    const sorted = [...worn].sort((a, b) => a.itemId - b.itemId);
    const vos = await Promise.all(
      sorted.map(
        async (item) =>
          [
            item.wearRecordId,
            new WornItemVo({
              itemId: item.itemId,
              itemName: item.itemName,
              itemCategory: item.itemCategory,
              imageUrl: item.itemImageKey === null ? null : await sign(item.itemImageKey),
              isDeleted: !activeIds.has(item.itemId),
            }),
          ] as const,
      ),
    );
    const byRecord = new Map<number, WornItemVo[]>();
    for (const [wearRecordId, vo] of vos) {
      byRecord.set(wearRecordId, [...(byRecord.get(wearRecordId) ?? []), vo]);
    }
    return byRecord;
  }
}
