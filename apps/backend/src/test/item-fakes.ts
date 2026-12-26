import { ConflictError, NotFoundError } from '../domain/error';
import type { ItemCondition } from '../domain/item/condition/item-condition';
import { Item } from '../domain/item/entity/item';
import { ItemImage } from '../domain/item/entity/item-image';
import type { ItemProduct } from '../domain/item/entity/item-product';
import type { ItemImageRepository } from '../domain/item/repository/item-image-repository';
import type { ItemProductRepository } from '../domain/item/repository/item-product-repository';
import type { ItemRepository } from '../domain/item/repository/item-repository';
import { ItemCursor } from '../domain/item/valueobject/item-cursor';
import type { WearRecordItemRepository } from '../domain/wear-record/repository/wear-record-item-repository';
import type { WearStatsVo } from '../domain/wear-record/valueobject/wear-stats-vo';

/** 最小の JPEG（形式の確認・EXIF の除去を通る。テスト用）。 */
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

const copy = (item: Item) => new Item({ ...item });
const copyImage = (image: ItemImage) => new ItemImage({ ...image });

/** メモリーの着用履歴のアイテム（集計・参照されている画像はテストで設定する）。 */
export class MemoryWearRecordItemRepository implements WearRecordItemRepository {
  /** アイテム ID → 着用の集計。 */
  readonly stats = new Map<number, WearStatsVo>();
  /** 着用履歴から参照されている画像のキー。 */
  readonly referencedKeys = new Set<string>();

  findWearStats(_userId: number, itemIds: readonly number[]): Promise<WearStatsVo[]> {
    return Promise.resolve(itemIds.flatMap((id) => (this.stats.has(id) ? [this.stats.get(id)!] : [])));
  }

  findReferencedImageKeys(_userId: number, keys: readonly string[]): Promise<Set<string>> {
    return Promise.resolve(new Set(keys.filter((key) => this.referencedKeys.has(key))));
  }
}

/**
 * メモリーのアイテム（テスト用）。並び替え・キーワードは DB の実装と同じ考え方で JS で行う
 * （並び替えの値の比較は DB の照合順序と違うことがあるため、DB の動きは結合テストで確かめる）。
 */
export class MemoryItemRepository implements ItemRepository {
  readonly rows: Item[] = [];
  private nextId = 1;

  constructor(private readonly wear: MemoryWearRecordItemRepository = new MemoryWearRecordItemRepository()) {}

  private find(userId: number, id: number) {
    return this.rows.find((row) => row.id === id && row.userId === userId && row.deletedAt === null);
  }

  findById(userId: number, id: number): Promise<Item | null> {
    const row = this.find(userId, id);
    return Promise.resolve(row ? copy(row) : null);
  }

  findByCondition(condition: ItemCondition): Promise<Item[]> {
    const keyword = condition.keyword?.toLowerCase();
    const value = (row: Item) =>
      ItemCursor.of(condition.sort, condition.sortType, row, this.wear.stats.get(row.requiredId)?.lastWornOn ?? null)
        .value;
    const direction = condition.sortType === 'desc' ? -1 : 1;
    const compare = (a: Item, b: Item) =>
      (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : a.requiredId - b.requiredId) * direction;
    const rows = this.rows
      .filter((row) => row.userId === condition.userId && row.deletedAt === null)
      .filter((row) => condition.categories.length === 0 || condition.categories.includes(row.category))
      .filter((row) => !condition.favoritesOnly || row.isFavorite)
      .filter(
        (row) =>
          !keyword ||
          [row.name, row.brand, row.material, row.memo].some((text) => text?.toLowerCase().includes(keyword)),
      )
      .sort(compare)
      .filter((row) => {
        if (!condition.after) return true;
        const v = value(row);
        if (v !== condition.after.value) return (v > condition.after.value ? 1 : -1) * direction > 0;
        return (row.requiredId - condition.after.id) * direction > 0;
      })
      .slice(0, condition.limit + 1);
    return Promise.resolve(rows.map(copy));
  }

  create(item: Item): Promise<Item> {
    const created = new Item({ ...item, id: this.nextId++ });
    this.rows.push(created);
    return Promise.resolve(copy(created));
  }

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

  updateFavorite(item: Item): Promise<void> {
    const row = this.find(item.userId, item.requiredId);
    if (row) row.isFavorite = item.isFavorite;
    return Promise.resolve();
  }
}

/** メモリーのアイテムの画像。 */
export class MemoryItemImageRepository implements ItemImageRepository {
  readonly rows: ItemImage[] = [];
  private nextId = 1;

  findByItemId(itemId: number): Promise<ItemImage[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.itemId === itemId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(copyImage),
    );
  }

  async findRepresentativesByItemIds(itemIds: readonly number[]): Promise<ItemImage[]> {
    const firsts = await Promise.all(itemIds.map(async (id) => (await this.findByItemId(id))[0]));
    return firsts.filter((image): image is ItemImage => image !== undefined);
  }

  create(images: readonly ItemImage[]): Promise<void> {
    for (const image of images) this.rows.push(new ItemImage({ ...image, id: this.nextId++ }));
    return Promise.resolve();
  }

  deleteByIds(itemId: number, ids: readonly number[]): Promise<void> {
    for (let i = this.rows.length - 1; i >= 0; i -= 1) {
      const row = this.rows[i]!;
      if (row.itemId === itemId && ids.includes(row.requiredId)) this.rows.splice(i, 1);
    }
    return Promise.resolve();
  }

  updateSortOrders(itemId: number, images: readonly ItemImage[]): Promise<void> {
    for (const image of images) {
      const row = this.rows.find((r) => r.itemId === itemId && r.id === image.id);
      if (row) row.sortOrder = image.sortOrder;
    }
    return Promise.resolve();
  }

  /** アイテムの画像のキー（表示順。テストの確認用）。 */
  keysOf(itemId: number): string[] {
    return this.rows
      .filter((row) => row.itemId === itemId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((row) => row.storageKey);
  }
}

/** メモリーの商品情報。 */
export class MemoryItemProductRepository implements ItemProductRepository {
  readonly rows = new Map<number, ItemProduct>();

  findByItemId(itemId: number): Promise<ItemProduct | null> {
    return Promise.resolve(this.rows.get(itemId) ?? null);
  }
}

/** アイテムの機能の偽物一式（着用の集計を、一覧の並び替えと共有する）。 */
export function memoryItemRepositories() {
  const wearRecordItems = new MemoryWearRecordItemRepository();
  return {
    items: new MemoryItemRepository(wearRecordItems),
    itemImages: new MemoryItemImageRepository(),
    itemProducts: new MemoryItemProductRepository(),
    wearRecordItems,
  };
}
