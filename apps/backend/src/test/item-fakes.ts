import { BusinessRuleError, ConflictError, NotFoundError } from '../domain/error';
import type {
  ItemAttributes,
  ItemDetail,
  ItemImagePlan,
  ItemQuery,
  ItemRepository,
  ItemSummaryRecord,
} from '../domain/item';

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

type StoredItem = ItemDetail & { userId: number; deletedAt: Date | null };

/**
 * メモリーのアイテム（テスト用）。並び替え・キーワードは DB の実装と同じ考え方で JS で行う
 * （並び替えの値の比較は DB の照合順序と違うことがあるため、DB の動きは結合テストで確かめる）。
 */
export class MemoryItemRepository implements ItemRepository {
  readonly rows: StoredItem[] = [];
  /** 着用履歴から参照されている画像のキー（テストで設定する）。 */
  readonly referencedKeys = new Set<string>();
  private nextItemId = 1;
  private nextImageId = 1;

  create(userId: number, inputs: readonly (ItemAttributes & { imageKeys: readonly string[] })[], now: Date) {
    const ids = inputs.map(({ imageKeys, ...attributes }) => {
      const id = this.nextItemId++;
      this.rows.push({
        ...attributes,
        id,
        userId,
        isFavorite: false,
        images: imageKeys.map((storageKey) => ({ id: this.nextImageId++, storageKey })),
        product: null,
        lastWornOn: null,
        wearCount: 0,
        version: 0,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      });
      return id;
    });
    return Promise.resolve(ids);
  }

  private find(userId: number, itemId: number) {
    return this.rows.find((row) => row.id === itemId && row.userId === userId && row.deletedAt === null);
  }

  findById(userId: number, itemId: number): Promise<ItemDetail | null> {
    const row = this.find(userId, itemId);
    if (!row) return Promise.resolve(null);
    const { userId: _userId, deletedAt: _deletedAt, ...item } = row;
    return Promise.resolve(structuredClone(item));
  }

  list(userId: number, query: ItemQuery): Promise<(ItemSummaryRecord & { sortValue: string | null })[]> {
    const keyword = query.keyword?.toLowerCase();
    const value = (row: StoredItem) =>
      query.sort === 'name'
        ? row.name
        : query.sort === 'last_worn_on'
          ? (row.lastWornOn ?? '')
          : row.createdAt.toISOString();
    const direction = query.sortType === 'desc' ? -1 : 1;
    const compare = (a: StoredItem, b: StoredItem) =>
      (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : a.id - b.id) * direction;
    const rows = this.rows
      .filter((row) => row.userId === userId && row.deletedAt === null)
      .filter((row) => query.categories.length === 0 || query.categories.includes(row.category))
      .filter((row) => !query.favoritesOnly || row.isFavorite)
      .filter(
        (row) =>
          !keyword ||
          [row.name, row.brand, row.material, row.memo].some((text) => text?.toLowerCase().includes(keyword)),
      )
      .sort(compare)
      .filter((row) => {
        if (!query.after) return true;
        const afterValue = query.after.value ?? '';
        const v = value(row);
        if (v !== afterValue) return (v > afterValue ? 1 : -1) * direction > 0;
        return (row.id - query.after.id) * direction > 0;
      })
      .slice(0, query.limit + 1);
    return Promise.resolve(
      rows.map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        color: row.color,
        brand: row.brand,
        isFavorite: row.isFavorite,
        imageKey: row.images[0]?.storageKey ?? null,
        sortValue: value(row),
      })),
    );
  }

  update(
    userId: number,
    itemId: number,
    input: { attributes: ItemAttributes; images: ItemImagePlan; version: number },
    now: Date,
  ): Promise<{ removedKeys: string[] }> {
    const row = this.find(userId, itemId);
    if (!row) return Promise.reject(new NotFoundError());
    if (row.version !== input.version) return Promise.reject(new ConflictError('version_conflict'));
    const byId = new Map(row.images.map((image) => [image.id, image]));
    if (input.images.some((image) => image.kind === 'existing' && !byId.has(image.id))) {
      return Promise.reject(new BusinessRuleError('image_not_found'));
    }
    const images = input.images.map((image) =>
      image.kind === 'existing' ? byId.get(image.id)! : { id: this.nextImageId++, storageKey: image.storageKey },
    );
    const keptIds = new Set(images.map((image) => image.id));
    const removedKeys = row.images.filter((image) => !keptIds.has(image.id)).map((image) => image.storageKey);
    Object.assign(row, input.attributes, { images, version: row.version + 1, updatedAt: now });
    return Promise.resolve({ removedKeys });
  }

  setFavorite(userId: number, itemId: number, isFavorite: boolean): Promise<boolean> {
    const row = this.find(userId, itemId);
    if (row) row.isFavorite = isFavorite;
    return Promise.resolve(row !== undefined);
  }

  softDelete(userId: number, itemId: number, version: number, now: Date): Promise<void> {
    const row = this.find(userId, itemId);
    if (!row) return Promise.reject(new NotFoundError());
    if (row.version !== version) return Promise.reject(new ConflictError('version_conflict'));
    Object.assign(row, { deletedAt: now, version: row.version + 1 });
    return Promise.resolve();
  }

  findKeysReferencedByWearRecords(_userId: number, keys: readonly string[]): Promise<Set<string>> {
    return Promise.resolve(new Set(keys.filter((key) => this.referencedKeys.has(key))));
  }
}
