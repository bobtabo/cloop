import type { Context } from 'hono';

import type { Category } from '@cloop/shared';
import type { TransactionRunner } from '../../application/port/transaction';
import { ItemAddDto } from '../../application/usecase/item/dto/item-add-dto';
import { ItemDeleteDto } from '../../application/usecase/item/dto/item-delete-dto';
import { ItemDetailDto } from '../../application/usecase/item/dto/item-detail-dto';
import { ItemFavoriteDto } from '../../application/usecase/item/dto/item-favorite-dto';
import { ItemListDto } from '../../application/usecase/item/dto/item-list-dto';
import { type ItemImageInput, ItemUpdateDto } from '../../application/usecase/item/dto/item-update-dto';
import { ItemAdd } from '../../application/usecase/item/item-add';
import { ItemDelete } from '../../application/usecase/item/item-delete';
import { ItemDetail } from '../../application/usecase/item/item-detail';
import { ItemFavorite } from '../../application/usecase/item/item-favorite';
import { ItemList } from '../../application/usecase/item/item-list';
import { ItemService, type ItemServiceDeps } from '../../application/usecase/item/item-service';
import { ItemUpdate } from '../../application/usecase/item/item-update';
import { NotFoundError } from '../../domain/error';
import type { ItemAttributes } from '../../domain/item/entity/item';
import type { ItemSort, SortType } from '../../domain/item/valueobject/item-cursor';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { ItemResponse } from '../response/item-response';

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

export type ItemControllerDeps = Omit<ItemServiceDeps, 'logger'> & { transactions: TransactionRunner };

/** アイテム管理（クローゼット）の API（#32）。入力を DTO にしてユースケースを呼び、値オブジェクトを応答にする。 */
export class ItemController {
  constructor(private readonly deps: ItemControllerDeps) {}

  /** リクエストのロガーを使う Service。 */
  private service(c: Context<AppEnv>): ItemService {
    return new ItemService({ ...this.deps, logger: c.get('logger') });
  }

  private itemId(c: Context<AppEnv>): number {
    return c.get('input').path.id as number;
  }

  async add(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createItems'>;
    const dto = new ItemAddDto(
      requireUserId(c),
      body.items.map((item) => ({ ...toAttributes(item), imageKeys: item.image_keys })),
    );
    const created = await new ItemAdd(this.service(c), this.deps.transactions, c.get('logger')).execute(dto);
    return c.json({ data: created.map((vo) => ItemResponse.detail(vo)) });
  }

  async list(c: Context<AppEnv>) {
    const query = c.get('input').query;
    const dto = new ItemListDto(
      requireUserId(c),
      (query.keyword as string | undefined)?.trim() || null,
      (query.categories as Category[] | undefined) ?? [],
      query.is_favorite === true,
      (query.sort as ItemSort | undefined) ?? 'created_at',
      (query.sort_type as SortType | undefined) ?? 'desc',
      (query.limit as number | undefined) ?? DEFAULT_LIMIT,
      (query.cursor as string | undefined) ?? null,
    );
    return c.json(ItemResponse.list(await new ItemList(this.service(c)).execute(dto)));
  }

  async detail(c: Context<AppEnv>) {
    const vo = await new ItemDetail(this.service(c)).execute(new ItemDetailDto(requireUserId(c), this.itemId(c)));
    return c.json(ItemResponse.detail(vo));
  }

  async update(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'updateItem'>;
    const images: ItemImageInput[] = body.images.map((image) =>
      'image_id' in image ? { imageId: image.image_id } : { imageKey: image.image_key },
    );
    const dto = new ItemUpdateDto(requireUserId(c), this.itemId(c), toAttributes(body), images, body.version);
    await new ItemUpdate(this.service(c), this.deps.transactions).execute(dto);
    return c.json({ message: 'SUCCESS' });
  }

  async favorite(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'favoriteItem'>;
    await new ItemFavorite(this.service(c)).execute(
      new ItemFavoriteDto(requireUserId(c), this.itemId(c), body.is_favorite),
    );
    return c.json({ message: 'SUCCESS' });
  }

  async delete(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'deleteItem'>;
    await new ItemDelete(this.service(c)).execute(new ItemDeleteDto(requireUserId(c), this.itemId(c), body.version));
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * 一括登録の冪等キーの再送の応答（署名付き URL は 1 時間で切れるため、登録したアイテムを読み直して返す）。
   * その後に削除されたアイテムは含めない。編集されていれば編集後の値。
   */
  async replayAdd(body: unknown, c: Context<AppEnv>) {
    const ids = ((body as { data?: { id: number }[] }).data ?? []).map((item) => item.id);
    const usecase = new ItemDetail(this.service(c));
    const userId = requireUserId(c);
    const details = await Promise.all(
      ids.map((id) =>
        usecase.execute(new ItemDetailDto(userId, id)).catch((error: unknown) => {
          if (error instanceof NotFoundError) return null;
          throw error;
        }),
      ),
    );
    return { data: details.flatMap((vo) => (vo ? [ItemResponse.detail(vo)] : [])) };
  }
}
