/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import type { TransactionRunner } from '../../support/database/transaction-runner';
import { ItemAddDto } from '../../application/item/dto/item-add-dto';
import { ItemAttributesDto } from '../../application/item/dto/item-attributes-dto';
import { ItemDeleteDto } from '../../application/item/dto/item-delete-dto';
import { ItemDetailDto } from '../../application/item/dto/item-detail-dto';
import { ItemFavoriteDto } from '../../application/item/dto/item-favorite-dto';
import { ItemListDto } from '../../application/item/dto/item-list-dto';
import { type ItemImageInput, ItemUpdateDto } from '../../application/item/dto/item-update-dto';
import { ItemAdd } from '../../application/item/item-add';
import { ItemDelete } from '../../application/item/item-delete';
import { ItemDetail } from '../../application/item/item-detail';
import { ItemFavorite } from '../../application/item/item-favorite';
import { ItemList } from '../../application/item/item-list';
import { ItemService, type ItemServiceDeps } from '../../application/item/item-service';
import { ItemUpdate } from '../../application/item/item-update';
import { NotFoundError } from '../../support/errors/not-found-error';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { assign } from '../../support/mappers/assign';
import { ItemResponse } from '../response/item-response';

/**
 * 本文の属性（スネークケース。省略は null）を、アイテムの属性にします。
 *
 * @param body - リクエストの本文
 * @returns アイテムの属性の DTO
 */
const toAttributes = (body: object): ItemAttributesDto => assign(new ItemAttributesDto(), body);

export type ItemControllerDeps = Omit<ItemServiceDeps, 'logger'> & { transactions: TransactionRunner };

/**
 * アイテム管理（クローゼット）の API の Controller クラスです（#32）。入力を DTO にしてユースケースを呼び、値オブジェクトを応答にします。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: ItemControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - リクエストのコンテキスト
   * @returns アイテムの Service
   */
  private service(c: Context<AppEnv>): ItemService {
    return new ItemService({ ...this.deps, logger: c.get('logger') });
  }

  /**
   * パスのアイテム ID を返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns アイテム ID
   */
  private itemId(c: Context<AppEnv>): number {
    return c.get('input').path.id as number;
  }

  /**
   * アイテムを一括登録します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 登録したアイテムの応答
   */
  async add(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createItems'>;
    const dto = new ItemAddDto(
      requireUserId(c),
      body.items.map((item) => ({ ...toAttributes(item), imageKeys: item.image_keys })),
    );
    const created = await new ItemAdd(this.service(c), this.deps.transactions, c.get('logger')).execute(dto);
    return c.json({ data: created.map((vo) => ItemResponse.detail(vo)) });
  }

  /**
   * アイテムの一覧の 1 ページを返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 一覧の応答
   */
  async list(c: Context<AppEnv>) {
    const query = c.get('input').query;
    const dto = assign(new ItemListDto(), {
      ...query,
      userId: requireUserId(c),
      keyword: (query.keyword as string | undefined)?.trim() || null,
    });
    return c.json(ItemResponse.list(await new ItemList(this.service(c)).execute(dto)));
  }

  /**
   * アイテムの詳細を返します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 詳細の応答
   */
  async detail(c: Context<AppEnv>) {
    const vo = await new ItemDetail(this.service(c)).execute(new ItemDetailDto(requireUserId(c), this.itemId(c)));
    return c.json(ItemResponse.detail(vo));
  }

  /**
   * アイテムを編集します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功の応答
   */
  async update(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'updateItem'>;
    const images: ItemImageInput[] = body.images.map((image) =>
      'image_id' in image ? { imageId: image.image_id } : { imageKey: image.image_key },
    );
    const dto = new ItemUpdateDto(requireUserId(c), this.itemId(c), toAttributes(body), images, body.version);
    await new ItemUpdate(this.service(c), this.deps.transactions).execute(dto);
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * お気に入りを登録・解除します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功の応答
   */
  async favorite(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'favoriteItem'>;
    await new ItemFavorite(this.service(c)).execute(
      new ItemFavoriteDto(requireUserId(c), this.itemId(c), body.is_favorite),
    );
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * アイテムを削除します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功の応答
   */
  async delete(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'deleteItem'>;
    await new ItemDelete(this.service(c)).execute(new ItemDeleteDto(requireUserId(c), this.itemId(c), body.version));
    return c.json({ message: 'SUCCESS' });
  }

  /**
   * 一括登録の冪等キーの再送の応答を作ります（署名付き URL は 1 時間で切れるため、登録したアイテムを読み直して返します）。
   *
   * その後に削除されたアイテムは含めません。編集されていれば編集後の値です。
   *
   * @param body - 保持した応答の本文
   * @param c - リクエストのコンテキスト
   * @returns 読み直したアイテムの応答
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
