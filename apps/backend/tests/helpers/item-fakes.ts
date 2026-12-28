/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ConflictError } from '../../src/errors/conflict-error';
import { NotFoundError } from '../../src/errors/not-found-error';
import type { ItemCondition } from '../../src/domain/item/condition/item-condition';
import type { ItemImageCondition } from '../../src/domain/item/condition/item-image-condition';
import type { ItemProductCondition } from '../../src/domain/item/condition/item-product-condition';
import { Item } from '../../src/domain/item/entity/item';
import { ItemImage } from '../../src/domain/item/entity/item-image';
import type { ItemProduct } from '../../src/domain/item/entity/item-product';
import type { ItemImageRepository } from '../../src/domain/item/repository/item-image-repository';
import type { ItemProductRepository } from '../../src/domain/item/repository/item-product-repository';
import type { ItemRepository } from '../../src/domain/item/repository/item-repository';
import { ItemCursor } from '../../src/domain/item/valueobject/item-cursor';
import type { WearRecordCondition } from '../../src/domain/wear-record/condition/wear-record-condition';
import type { WearRecordItemCondition } from '../../src/domain/wear-record/condition/wear-record-item-condition';
import { WearRecord } from '../../src/domain/wear-record/entity/wear-record';
import { WearRecordItem } from '../../src/domain/wear-record/entity/wear-record-item';
import type { WearRecordItemRepository } from '../../src/domain/wear-record/repository/wear-record-item-repository';
import type { WearRecordRepository } from '../../src/domain/wear-record/repository/wear-record-repository';
import type { WearStatsVo } from '../../src/domain/wear-record/valueobject/wear-stats-vo';

/**
 * JPEG のセグメント（マーカーと長さと中身）を作ります（最小の JPEG を作るため）。
 *
 * @param marker - マーカー
 * @param payload - 中身
 * @returns セグメントのバイト列
 */
const segment = (marker: number, payload: number[]) => [0xff, marker, 0, payload.length + 2, ...payload];
export const tinyJpeg = Uint8Array.from([
  0xff,
  0xd8,
  ...segment(0xdb, [0, 1, 2]),
  ...segment(0xc0, [8, 0, 1, 0, 1, 1, 1, 0x11, 0]),
  ...segment(0xda, [1, 1, 0, 0, 63, 0]),
  0x12,
  0x34,
  0xff,
  0xd9,
]);

/**
 * アイテムを複製します。
 *
 * @param item - アイテム
 * @returns 複製したアイテム
 */
const copy = (item: Item) => new Item({ ...item });

/**
 * 配列の条件（null は絞らない）に値が入っているかを判定します。
 *
 * @param values - 条件の値
 * @param value - 値
 * @returns 入っていれば true
 */
const within = <T>(values: readonly T[] | null, value: T) => values === null || values.includes(value);

/**
 * Condition の指定した項目（null 以外）がすべて行と等しいかを判定します（日時は時刻で比べます）。
 * 配列の項目は呼ぶ側で比べます。
 *
 * @param row - 行
 * @param condition - 検索条件
 * @returns すべて等しければ true
 */
function matches(row: object, condition: object): boolean {
  return Object.entries(condition).every(([key, value]) => {
    if (value === null || Array.isArray(value) || !(key in row)) return true;
    const actual = (row as Record<string, unknown>)[key];
    return value instanceof Date && actual instanceof Date ? value.getTime() === actual.getTime() : actual === value;
  });
}
/**
 * 画像を複製します。
 *
 * @param image - 画像
 * @returns 複製した画像
 */
const copyImage = (image: ItemImage) => new ItemImage({ ...image });

/**
 * メモリーの着用履歴のアイテムの Repository クラスです（集計・参照されている画像はテストで設定します）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryWearRecordItemRepository implements WearRecordItemRepository {
  /** アイテム ID → 着用の集計。 */
  readonly stats = new Map<number, WearStatsVo>();
  /** 着用履歴から参照されている画像のキー。 */
  readonly referencedKeys = new Set<string>();
  /** 着用したアイテム（テストで設定します）。 */
  readonly rows: WearRecordItem[] = [];

  /**
   * {@inheritDoc WearRecordItemRepository.findByCondition}
   */
  findByCondition(condition: WearRecordItemCondition): Promise<WearRecordItem[]> {
    return Promise.resolve(
      this.rows
        .filter(
          (row) =>
            matches(row, condition) &&
            within(condition.wearRecordIds, row.wearRecordId) &&
            within(condition.itemIds, row.itemId),
        )
        .map((row) => new WearRecordItem({ ...row })),
    );
  }

  /**
   * {@inheritDoc WearRecordItemRepository.findWearStats}
   */
  findWearStats(condition: WearRecordItemCondition): Promise<WearStatsVo[]> {
    return Promise.resolve(
      [...this.stats.values()].filter(
        (stat) =>
          (condition.itemId === null || stat.itemId === condition.itemId) && within(condition.itemIds, stat.itemId),
      ),
    );
  }

  /**
   * {@inheritDoc WearRecordItemRepository.findReferencedImageKeys}
   */
  findReferencedImageKeys(condition: WearRecordItemCondition): Promise<Set<string>> {
    const fromRows = this.rows
      .filter((row) => condition.userId === null || row.userId === condition.userId)
      .flatMap((row) => (row.itemImageKey === null ? [] : [row.itemImageKey]));
    return Promise.resolve(
      new Set(
        [...this.referencedKeys, ...fromRows].filter(
          (key) =>
            (condition.itemImageKey === null || key === condition.itemImageKey) && within(condition.itemImageKeys, key),
        ),
      ),
    );
  }

  /**
   * {@inheritDoc WearRecordItemRepository.create}
   */
  create(items: readonly WearRecordItem[]): Promise<void> {
    this.rows.push(...items.map((item) => new WearRecordItem({ ...item })));
    return Promise.resolve();
  }

  /**
   * {@inheritDoc WearRecordItemRepository.deleteByCondition}
   */
  async deleteByCondition(condition: WearRecordItemCondition): Promise<void> {
    const removed = new Set(await this.findByCondition(condition).then((rows) => rows.map(key)));
    for (let i = this.rows.length - 1; i >= 0; i -= 1) {
      if (removed.has(key(this.rows[i]!))) this.rows.splice(i, 1);
    }
  }
}

/**
 * 着用したアイテムの行のキー（着用履歴 ID とアイテム ID）を作ります。
 *
 * @param row - 着用したアイテム
 * @returns 行のキー
 */
const key = (row: WearRecordItem) => `${row.wearRecordId}:${row.itemId}`;

/**
 * メモリーのアイテムの Repository クラスです（テスト用）。
 * 並び替え・キーワードは DB の実装と同じ考え方で JS で行います。
 * 並び替えの値の比較は DB の照合順序と違うことがあるため、DB の動きは結合テストで確かめます。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryItemRepository implements ItemRepository {
  readonly rows: Item[] = [];
  private nextId = 1;

  /**
   * コンストラクタです。
   *
   * @param wear - 着用の集計（並び替えに使う）
   */
  constructor(private readonly wear: MemoryWearRecordItemRepository = new MemoryWearRecordItemRepository()) {}

  /**
   * 本人のアイテムを探します。
   *
   * @param userId - ユーザー ID
   * @param id - アイテム ID
   * @returns アイテム。
   * 無ければ undefined
   */
  private find(userId: number, id: number) {
    return this.rows.find((row) => row.id === id && row.userId === userId && row.deletedAt === null);
  }

  /**
   * 論理削除されていない、条件に合う行を返します。
   *
   * @param condition - 検索条件
   * @returns アイテムの一覧
   */
  private filter(condition: ItemCondition) {
    const keyword = condition.keyword?.toLowerCase();
    return this.rows
      .filter((row) => row.deletedAt === null && matches(row, condition))
      .filter((row) => within(condition.ids, row.requiredId))
      .filter((row) => condition.categories === null || condition.categories.includes(row.category))
      .filter(
        (row) =>
          !keyword ||
          [row.name, row.brand, row.material, row.memo].some((text) => text?.toLowerCase().includes(keyword)),
      );
  }

  /**
   * {@inheritDoc ItemRepository.findById}
   */
  findById(condition: ItemCondition): Promise<Item | null> {
    const [row] = this.filter(condition);
    return Promise.resolve(row ? copy(row) : null);
  }

  /**
   * {@inheritDoc ItemRepository.findByCondition}
   */
  findByCondition(condition: ItemCondition): Promise<Item[]> {
    const value = (row: Item) =>
      ItemCursor.of(condition.sort, condition.sortType, row, this.wear.stats.get(row.requiredId)?.lastWornOn ?? null)
        .value;
    const direction = condition.sortType === 'desc' ? -1 : 1;
    const compare = (a: Item, b: Item) =>
      (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : a.requiredId - b.requiredId) * direction;
    const rows = this.filter(condition)
      .sort(compare)
      .filter((row) => {
        if (!condition.after) return true;
        const v = value(row);
        if (v !== condition.after.value) return (v > condition.after.value ? 1 : -1) * direction > 0;
        return (row.requiredId - condition.after.id) * direction > 0;
      })
      .slice(0, condition.limit === null ? undefined : condition.limit + 1);
    return Promise.resolve(rows.map(copy));
  }

  /**
   * {@inheritDoc ItemRepository.create}
   */
  create(item: Item): Promise<Item> {
    const created = new Item({ ...item, id: this.nextId++ });
    this.rows.push(created);
    return Promise.resolve(copy(created));
  }

  /**
   * {@inheritDoc ItemRepository.update}
   */
  update(item: Item, version: number): Promise<void> {
    const row = this.find(item.userId, item.requiredId);
    if (!row) return Promise.reject(new NotFoundError());
    if (row.version !== version) return Promise.reject(new ConflictError('version_conflict'));
    Object.assign(row, item.attributes(), {
      deletedAt: item.deletedAt,
      version: version + 1,
      updatedAt: item.updatedAt,
    });
    return Promise.resolve();
  }

  /**
   * {@inheritDoc ItemRepository.updateFavorite}
   */
  updateFavorite(item: Item): Promise<void> {
    const row = this.find(item.userId, item.requiredId);
    if (row) row.isFavorite = item.isFavorite;
    return Promise.resolve();
  }
}

/**
 * メモリーのアイテムの画像の Repository クラスです（テスト用）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryItemImageRepository implements ItemImageRepository {
  readonly rows: ItemImage[] = [];
  private nextId = 1;

  /**
   * 条件に合う画像を返します。
   *
   * @param condition - 検索条件
   * @returns 画像の一覧
   */
  private filter(condition: ItemImageCondition) {
    return this.rows.filter(
      (row) =>
        matches(row, condition) &&
        within(condition.ids, row.requiredId) &&
        within(condition.itemIds, row.itemId) &&
        within(condition.storageKeys, row.storageKey),
    );
  }

  /**
   * {@inheritDoc ItemImageRepository.findByCondition}
   */
  findByCondition(condition: ItemImageCondition): Promise<ItemImage[]> {
    return Promise.resolve(
      this.filter(condition)
        .sort((a, b) => a.itemId - b.itemId || a.sortOrder - b.sortOrder)
        .map(copyImage),
    );
  }

  /**
   * {@inheritDoc ItemImageRepository.findRepresentatives}
   */
  async findRepresentatives(condition: ItemImageCondition): Promise<ItemImage[]> {
    const firsts = new Map<number, ItemImage>();
    for (const image of await this.findByCondition(condition)) {
      if (!firsts.has(image.itemId)) firsts.set(image.itemId, image);
    }
    return [...firsts.values()];
  }

  /**
   * {@inheritDoc ItemImageRepository.create}
   */
  create(images: readonly ItemImage[]): Promise<void> {
    for (const image of images) this.rows.push(new ItemImage({ ...image, id: this.nextId++ }));
    return Promise.resolve();
  }

  /**
   * {@inheritDoc ItemImageRepository.deleteByCondition}
   */
  deleteByCondition(condition: ItemImageCondition): Promise<void> {
    const removed = new Set(this.filter(condition));
    for (let i = this.rows.length - 1; i >= 0; i -= 1) {
      if (removed.has(this.rows[i]!)) this.rows.splice(i, 1);
    }
    return Promise.resolve();
  }

  /**
   * {@inheritDoc ItemImageRepository.updateSortOrders}
   */
  updateSortOrders(images: readonly ItemImage[]): Promise<void> {
    for (const image of images) {
      const row = this.rows.find((r) => r.itemId === image.itemId && r.id === image.id);
      if (row) row.sortOrder = image.sortOrder;
    }
    return Promise.resolve();
  }

  /**
   * アイテムの画像のキーを、表示順に返します（テストの確認用）。
   *
   * @param itemId - アイテム ID
   * @returns 画像のキーの一覧
   */
  keysOf(itemId: number): string[] {
    return this.rows
      .filter((row) => row.itemId === itemId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((row) => row.storageKey);
  }
}

/**
 * メモリーの商品情報の Repository クラスです（テスト用）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryItemProductRepository implements ItemProductRepository {
  readonly rows = new Map<number, ItemProduct>();

  /**
   * {@inheritDoc ItemProductRepository.findById}
   */
  findById(condition: ItemProductCondition): Promise<ItemProduct | null> {
    return Promise.resolve([...this.rows.values()].find((row) => matches(row, condition)) ?? null);
  }

  /**
   * {@inheritDoc ItemProductRepository.save}
   */
  save(product: ItemProduct): Promise<void> {
    this.rows.set(product.itemId, product);
    return Promise.resolve();
  }

  /**
   * {@inheritDoc ItemProductRepository.deleteByCondition}
   */
  deleteByCondition(condition: ItemProductCondition): Promise<void> {
    for (const [key, row] of this.rows) if (matches(row, condition)) this.rows.delete(key);
    return Promise.resolve();
  }
}

/**
 * メモリーの着用履歴の Repository クラスです（着用履歴はテストで設定します）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class MemoryWearRecordRepository implements WearRecordRepository {
  readonly rows: WearRecord[] = [];
  private nextId = 1;

  /**
   * コンストラクタです。
   *
   * @param wear - 着用したアイテムの偽物（アイテムでの絞り込み・削除の連動に使います）
   */
  constructor(private readonly wear: MemoryWearRecordItemRepository = new MemoryWearRecordItemRepository()) {}

  /**
   * 条件に合う行を、着用日・ID の順に並べます（DB の実装と同じ考え方）。
   *
   * @param condition - 検索条件
   * @returns 条件に合う行
   */
  private filter(condition: WearRecordCondition): WearRecord[] {
    const sign = condition.sortType === 'desc' ? -1 : 1;
    const worn = condition.itemIds === null ? null : new Set(condition.itemIds);
    const after = condition.after;
    return this.rows
      .filter((row) => matches(row, { ...condition, limit: null }))
      .filter((row) => condition.scenes === null || (row.scene !== null && condition.scenes.includes(row.scene)))
      .filter((row) => condition.wornOnFrom === null || row.wornOn >= condition.wornOnFrom)
      .filter((row) => condition.wornOnTo === null || row.wornOn <= condition.wornOnTo)
      .filter(
        (row) => worn === null || this.wear.rows.some((item) => item.wearRecordId === row.id && worn.has(item.itemId)),
      )
      .filter(
        (row) =>
          !after ||
          sign * row.wornOn.localeCompare(after.wornOn) > 0 ||
          (row.wornOn === after.wornOn && sign * (row.requiredId - after.id) > 0),
      )
      .sort((a, b) => sign * (a.wornOn.localeCompare(b.wornOn) || a.requiredId - b.requiredId));
  }

  /**
   * {@inheritDoc WearRecordRepository.findById}
   */
  findById(condition: WearRecordCondition): Promise<WearRecord | null> {
    const [row] = this.filter(condition);
    return Promise.resolve(row ? new WearRecord({ ...row }) : null);
  }

  /**
   * {@inheritDoc WearRecordRepository.findByCondition}
   */
  findByCondition(condition: WearRecordCondition): Promise<WearRecord[]> {
    if ([condition.scenes, condition.itemIds].some((values) => values?.length === 0)) return Promise.resolve([]);
    const rows = this.filter(condition).map((row) => new WearRecord({ ...row }));
    return Promise.resolve(condition.limit === null ? rows : rows.slice(0, condition.limit));
  }

  /**
   * {@inheritDoc WearRecordRepository.create}
   */
  create(record: WearRecord): Promise<WearRecord> {
    const created = new WearRecord({ ...record, id: this.nextId++ });
    this.rows.push(created);
    return Promise.resolve(new WearRecord({ ...created }));
  }

  /**
   * 本人の行を探し、version を確かめます。
   *
   * @param record - 着用履歴
   * @param version - 更新前のバージョン
   * @returns 行の位置
   * @throws NotFoundError 本人の行が無いとき
   * @throws ConflictError version が違うとき
   */
  private locate(record: WearRecord, version: number): number {
    const index = this.rows.findIndex((row) => row.id === record.id && row.userId === record.userId);
    if (index < 0) throw new NotFoundError();
    if (this.rows[index]!.version !== version) throw new ConflictError('version_conflict');
    return index;
  }

  /**
   * {@inheritDoc WearRecordRepository.update}
   */
  update(record: WearRecord, version: number): Promise<void> {
    try {
      const index = this.locate(record, version);
      this.rows[index] = new WearRecord({ ...record, version: version + 1 });
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  /**
   * {@inheritDoc WearRecordRepository.delete}
   */
  delete(record: WearRecord, version: number): Promise<void> {
    try {
      this.rows.splice(this.locate(record, version), 1);
      // 着用したアイテムも消える（外部キーの ON DELETE CASCADE と同じ）
      for (let i = this.wear.rows.length - 1; i >= 0; i -= 1) {
        if (this.wear.rows[i]!.wearRecordId === record.id) this.wear.rows.splice(i, 1);
      }
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }
}

/**
 * アイテムの機能の偽物一式を作ります（着用の集計を、一覧の並び替えと共有します）。
 *
 * @returns アイテム・画像・商品情報・着用履歴・着用の Repository の偽物
 */
export function memoryItemRepositories() {
  const wearRecordItems = new MemoryWearRecordItemRepository();
  return {
    items: new MemoryItemRepository(wearRecordItems),
    itemImages: new MemoryItemImageRepository(),
    itemProducts: new MemoryItemProductRepository(),
    wearRecords: new MemoryWearRecordRepository(wearRecordItems),
    wearRecordItems,
  };
}
