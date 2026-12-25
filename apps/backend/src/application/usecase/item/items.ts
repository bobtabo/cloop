import { isOnOrBeforeToday } from '@cloop/shared';

import { NotFoundError, ValidationError } from '../../../domain/error';
import {
  type ItemAttributes,
  type ItemDetail,
  type ItemImagePlan,
  type ItemQuery,
  type ItemRepository,
  type ItemSummaryRecord,
} from '../../../domain/item';
import type { ImageSanitizer, ImageStorage } from '../../port/image-storage';
import type { Logger } from '../../port/logger';
import type { TransactionRunner } from '../../port/transaction';
import { promoteUploadedImage } from '../image/uploaded-images';

export type ItemDeps = {
  items: ItemRepository;
  transactions: TransactionRunner;
  storage: ImageStorage;
  sanitizer: ImageSanitizer;
  createId: () => string;
  now: () => Date;
  logger: Logger;
};

/** 購入日は今日以前（日本時間。#33）。field は違反の位置（例：`items[0].purchase_date`）。 */
function assertPurchaseDate(attributes: ItemAttributes, field: string, now: Date): void {
  if (attributes.purchaseDate !== null && !isOnOrBeforeToday(attributes.purchaseDate, { now: () => now })) {
    throw new ValidationError([{ field, code: 'out_of_range' }]);
  }
}

/**
 * 一時領域の画像を、保存領域に移す（EXIF を除いて保存する。#24）。
 * 移した画像のキーは、1 枚ごとに promoted に足す（途中の画像で失敗しても、それまでに移した画像を消せるように）。
 */
async function promoteAll(
  deps: ItemDeps,
  userId: number,
  imageKeys: readonly string[],
  promoted: string[],
): Promise<string[]> {
  const keys: string[] = [];
  for (const imageKey of imageKeys) {
    const key = await promoteUploadedImage(deps, { userId, imageKey });
    promoted.push(key);
    keys.push(key);
  }
  return keys;
}

/** 使われなくなった（登録・更新に失敗した）、保存領域に移した画像を消す。失敗はログだけにする。 */
async function discardPromoted(deps: ItemDeps, promoted: readonly string[]): Promise<void> {
  await deps.storage
    .delete(promoted)
    .catch((cleanupError: unknown) =>
      deps.logger.warn('item_image_cleanup_failed', { count: promoted.length, error: cleanupError }),
    );
}

/** 保存領域の画像を消す。着用履歴から参照されている画像は残す（#24）。失敗はログだけにする（登録・更新は確定済み）。 */
async function deleteUnreferencedImages(deps: ItemDeps, userId: number, keys: readonly string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    const referenced = await deps.items.findKeysReferencedByWearRecords(userId, keys);
    await deps.storage.delete(keys.filter((key) => !referenced.has(key)));
  } catch (error) {
    deps.logger.warn('item_image_delete_failed', { count: keys.length, error });
  }
}

/**
 * アイテムの一括登録（#32・#33）。確認・編集した複数のアイテムを、1 つのトランザクションで登録する。
 * - 1 件でも検証に失敗したら、全件を登録しない
 * - 一時領域の画像（本人のもの・期限内）が無ければ 400（image_not_found）
 * - 同じ画像を複数のアイテムに使うのは違反（各アイテムの中の重複は形式の検証で弾く）
 * 画像は先に保存領域に移す（S3 はトランザクションに入らない）。登録に失敗したら、移した画像を消す。
 */
export async function createItems<T>(
  deps: ItemDeps,
  userId: number,
  inputs: readonly (ItemAttributes & { imageKeys: readonly string[] })[],
  /**
   * 応答を作る（署名付き URL など）。トランザクションの中で呼び、失敗したら登録を取り消す
   * （確定した後に応答の作成で失敗すると、冪等キーが外れ、再送で二重に登録されるため）。
   */
  present: (items: ItemDetail[]) => Promise<T>,
): Promise<T> {
  const now = deps.now();
  const seen = new Set<string>();
  inputs.forEach((input, index) => {
    assertPurchaseDate(input, `items[${index}].purchase_date`, now);
    input.imageKeys.forEach((key, position) => {
      if (seen.has(key)) {
        throw new ValidationError([{ field: `items[${index}].image_keys[${position}]`, code: 'duplicated' }]);
      }
      seen.add(key);
    });
  });

  const promoted: string[] = [];
  let created: { count: number; response: T };
  try {
    const prepared: (ItemAttributes & { imageKeys: string[] })[] = [];
    for (const input of inputs) {
      prepared.push({ ...input, imageKeys: await promoteAll(deps, userId, input.imageKeys, promoted) });
    }
    // 応答に使う詳細もトランザクションの中で読む（確定した後に失敗して、使われている画像を消さないため）
    created = await deps.transactions.run(async () => {
      const ids = await deps.items.create(userId, prepared, now);
      const details = await Promise.all(ids.map((id) => deps.items.findById(userId, id)));
      const items = details.filter((item): item is ItemDetail => item !== null);
      return { count: items.length, response: await present(items) };
    });
  } catch (error) {
    // 登録できなかったら、保存領域に移した画像は使われないため消す
    await discardPromoted(deps, promoted);
    throw error;
  }
  deps.logger.info('items_created', { count: created.count, image_count: promoted.length });
  return created.response;
}

/** アイテムの一覧・検索（#32・#41）。論理削除済みは含めない。 */
export async function listItems(
  deps: Pick<ItemDeps, 'items'>,
  userId: number,
  query: ItemQuery,
): Promise<{ items: ItemSummaryRecord[]; last: { value: string | null; id: number } | null }> {
  const rows = await deps.items.list(userId, query);
  const page = rows.slice(0, query.limit);
  const last = rows.length > query.limit ? page.at(-1) : undefined;
  return {
    items: page.map(({ sortValue: _sortValue, ...item }) => item),
    last: last ? { value: last.sortValue, id: last.id } : null,
  };
}

/** アイテムの詳細。無い・ほかのユーザーの・論理削除済みは 404（#29）。 */
export async function getItem(deps: Pick<ItemDeps, 'items'>, userId: number, itemId: number): Promise<ItemDetail> {
  const item = await deps.items.findById(userId, itemId);
  if (!item) throw new NotFoundError();
  return item;
}

/** 編集後の画像（既存の画像の ID か、新しくアップロードした画像のキー）。 */
export type ItemImageInput = { imageId: number } | { imageKey: string };

/**
 * アイテムの編集（#32）。属性と画像（追加・削除・並び替え）を、楽観排他ロックで更新する。
 * - 送られなかった既存の画像は削除する。ファイルは、着用履歴から参照されていなければ消す（#24）
 * - そのアイテムの画像でない ID は 400（image_not_found）
 */
export async function updateItem(
  deps: ItemDeps,
  userId: number,
  itemId: number,
  input: { attributes: ItemAttributes; images: readonly ItemImageInput[]; version: number },
): Promise<void> {
  const now = deps.now();
  assertPurchaseDate(input.attributes, 'purchase_date', now);
  // 先に存在を確かめる（無いアイテムのために画像を移さない）
  await getItem(deps, userId, itemId);

  const newKeys = input.images.flatMap((image) => ('imageKey' in image ? [image.imageKey] : []));
  const promoted: string[] = [];
  let removedKeys: string[];
  try {
    const storageKeys = await promoteAll(deps, userId, newKeys, promoted);
    const byUploadKey = new Map(newKeys.map((key, index) => [key, storageKeys[index]!]));
    const plan: ItemImagePlan = input.images.map((image) =>
      'imageId' in image
        ? { kind: 'existing', id: image.imageId }
        : { kind: 'new', storageKey: byUploadKey.get(image.imageKey)! },
    );
    const result = await deps.transactions.run(() =>
      deps.items.update(userId, itemId, { attributes: input.attributes, images: plan, version: input.version }, now),
    );
    removedKeys = result.removedKeys;
  } catch (error) {
    await discardPromoted(deps, promoted);
    throw error;
  }
  await deleteUnreferencedImages(deps, userId, removedKeys);
}

/** お気に入りの登録・解除（同じ値を何度送っても結果は変わらない。version は確かめない。#32）。 */
export async function favoriteItem(
  deps: Pick<ItemDeps, 'items'>,
  userId: number,
  itemId: number,
  isFavorite: boolean,
): Promise<void> {
  if (!(await deps.items.setFavorite(userId, itemId, isFavorite))) throw new NotFoundError();
}

/** アイテムの削除（論理削除。着用履歴からは削除後も参照する。画像のファイルも残す）。 */
export async function deleteItem(
  deps: Pick<ItemDeps, 'items' | 'now'>,
  userId: number,
  itemId: number,
  version: number,
): Promise<void> {
  await deps.items.softDelete(userId, itemId, version, deps.now());
}
