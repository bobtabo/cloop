import { toJstDateTime } from '@cloop/shared';
import { Hono } from 'hono';

import type { IdempotencyStore } from '../../application/port/idempotency-store';
import type { ImageUrlSigner } from '../../application/port/image-storage';
import {
  createItems,
  deleteItem,
  favoriteItem,
  getItem,
  type ItemDeps,
  type ItemImageInput,
  listItems,
  updateItem,
} from '../../application/usecase/item/items';
import { ValidationError } from '../../domain/error';
import {
  decodeItemCursor,
  encodeItemCursor,
  type ItemAttributes,
  type ItemDetail,
  type ItemSort,
  type ItemSummaryRecord,
  type SortType,
} from '../../domain/item';
import type { AppEnv, BodyOf } from '../http/env';
import { type Authenticator, requireUserId } from '../middleware/authenticate';
import { DEFAULT_IDEMPOTENCY, idempotency } from '../middleware/idempotency';
import { validate } from '../middleware/validate';

/** 画像の表示用の署名付き URL の有効期限（秒。#24）。問い合わせのたびに作る。 */
export const ITEM_IMAGE_URL_EXPIRES_SECONDS = 60 * 60;
/** 一覧の件数の既定（#31）。 */
const DEFAULT_LIMIT = 10;

type AttributesBody = Omit<BodyOf<'createItems'>['items'][number], 'image_keys'>;

/** 本文の属性（スネークケース。省略は null）を、アイテムの属性にする。 */
function toAttributes(body: AttributesBody): ItemAttributes {
  return {
    name: body.name,
    category: body.category,
    color: body.color ?? null,
    pattern: body.pattern ?? null,
    material: body.material ?? null,
    thickness: body.thickness ?? null,
    size: body.size ?? null,
    brand: body.brand ?? null,
    purchasePrice: body.purchase_price ?? null,
    purchaseDate: body.purchase_date ?? null,
    purchaseShop: body.purchase_shop ?? null,
    memo: body.memo ?? null,
  };
}

/** アイテムの詳細の応答（OpenAPI の Item）。 */
async function toItemResponse(item: ItemDetail, signer: ImageUrlSigner) {
  const images = await Promise.all(
    item.images.map(async (image) => ({
      id: image.id,
      url: await signer.sign(image.storageKey, ITEM_IMAGE_URL_EXPIRES_SECONDS),
    })),
  );
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    color: item.color,
    pattern: item.pattern,
    material: item.material,
    thickness: item.thickness,
    size: item.size,
    brand: item.brand,
    purchase_price: item.purchasePrice,
    purchase_date: item.purchaseDate,
    purchase_shop: item.purchaseShop,
    memo: item.memo,
    is_favorite: item.isFavorite,
    images,
    product: item.product
      ? {
          service: item.product.service,
          product_name: item.product.productName,
          price: item.product.price,
          shop_name: item.product.shopName,
          url: item.product.url,
          fetched_at: toJstDateTime(item.product.fetchedAt),
        }
      : null,
    last_worn_on: item.lastWornOn,
    wear_count: item.wearCount,
    version: item.version,
    created_at: toJstDateTime(item.createdAt),
    updated_at: toJstDateTime(item.updatedAt),
  };
}

async function toSummaryResponse(item: ItemSummaryRecord, signer: ImageUrlSigner) {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    color: item.color,
    brand: item.brand,
    is_favorite: item.isFavorite,
    image_url: item.imageKey ? await signer.sign(item.imageKey, ITEM_IMAGE_URL_EXPIRES_SECONDS) : null,
  };
}

/** アイテム管理（クローゼット）の API（#32）。 */
export function itemsRoute(
  deps: Omit<ItemDeps, 'logger'> & {
    authenticate: Authenticator;
    idempotencyStore: IdempotencyStore;
    imageUrlSigner: ImageUrlSigner;
  },
) {
  const itemDeps = (logger: AppEnv['Variables']['logger']): ItemDeps => ({ ...deps, logger });
  const itemId = (path: Record<string, unknown>) => path.id as number;

  // 署名付き URL は 1 時間で切れるため、同じ冪等キーの再送には、登録したアイテムを読み直して返す
  // （その後に削除されたアイテムは含めない。編集されていれば編集後の値）
  const createIdempotency = idempotency(deps.idempotencyStore, {
    ...DEFAULT_IDEMPOTENCY,
    refreshReplay: async (body, c) => {
      const ids = ((body as { data?: { id: number }[] }).data ?? []).map((item) => item.id);
      const userId = requireUserId(c);
      const current = await Promise.all(ids.map((id) => deps.items.findById(userId, id)));
      return {
        data: await Promise.all(
          current
            .filter((item): item is ItemDetail => item !== null)
            .map((item) => toItemResponse(item, deps.imageUrlSigner)),
        ),
      };
    },
  });

  return new Hono<AppEnv>()
    .post('/items/store', deps.authenticate, validate('createItems'), createIdempotency, async (c) => {
      const body = c.get('input').body as BodyOf<'createItems'>;
      const response = await createItems(
        itemDeps(c.get('logger')),
        requireUserId(c),
        body.items.map((item) => ({ ...toAttributes(item), imageKeys: item.image_keys })),
        async (created) => ({
          data: await Promise.all(created.map((item) => toItemResponse(item, deps.imageUrlSigner))),
        }),
      );
      return c.json(response);
    })
    .get('/items', deps.authenticate, validate('listItems'), async (c) => {
      const query = c.get('input').query;
      const sort = (query.sort as ItemSort | undefined) ?? 'created_at';
      const sortType = (query.sort_type as SortType | undefined) ?? 'desc';
      const cursorText = query.cursor as string | undefined;
      const after = cursorText ? decodeItemCursor(cursorText, sort, sortType) : null;
      if (cursorText && !after) throw new ValidationError([{ field: 'cursor', code: 'invalid_format' }]);
      const keyword = (query.keyword as string | undefined)?.trim() || null;

      const result = await listItems(deps, requireUserId(c), {
        keyword,
        categories: (query.categories as ItemAttributes['category'][] | undefined) ?? [],
        favoritesOnly: query.is_favorite === true,
        sort,
        sortType,
        limit: (query.limit as number | undefined) ?? DEFAULT_LIMIT,
        after,
      });
      return c.json({
        items: await Promise.all(result.items.map((item) => toSummaryResponse(item, deps.imageUrlSigner))),
        next_cursor: result.last ? encodeItemCursor({ sort, sortType, ...result.last }) : null,
      });
    })
    .get('/items/:id', deps.authenticate, validate('getItem'), async (c) => {
      const item = await getItem(deps, requireUserId(c), itemId(c.get('input').path));
      return c.json(await toItemResponse(item, deps.imageUrlSigner));
    })
    .put('/items/:id/update', deps.authenticate, validate('updateItem'), async (c) => {
      const body = c.get('input').body as BodyOf<'updateItem'>;
      const images: ItemImageInput[] = body.images.map((image) =>
        'image_id' in image ? { imageId: image.image_id } : { imageKey: image.image_key },
      );
      await updateItem(itemDeps(c.get('logger')), requireUserId(c), itemId(c.get('input').path), {
        attributes: toAttributes(body),
        images,
        version: body.version,
      });
      return c.json({ message: 'SUCCESS' });
    })
    .patch('/items/:id/favorite', deps.authenticate, validate('favoriteItem'), async (c) => {
      const body = c.get('input').body as BodyOf<'favoriteItem'>;
      await favoriteItem(deps, requireUserId(c), itemId(c.get('input').path), body.is_favorite);
      return c.json({ message: 'SUCCESS' });
    })
    .delete('/items/:id/delete', deps.authenticate, validate('deleteItem'), async (c) => {
      const body = c.get('input').body as BodyOf<'deleteItem'>;
      await deleteItem(deps, requireUserId(c), itemId(c.get('input').path), body.version);
      return c.json({ message: 'SUCCESS' });
    });
}
