/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Context } from 'hono';

import { ItemProductAddDto } from '../../application/product/dto/item-product-add-dto';
import { ItemProductDeleteDto } from '../../application/product/dto/item-product-delete-dto';
import { ItemProductAdd } from '../../application/product/item-product-add';
import { ItemProductDelete } from '../../application/product/item-product-delete';
import { ProductService, type ProductServiceDeps } from '../../application/product/product-service';
import { ItemService } from '../../application/item/item-service';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { ItemResponse } from '../response/item-response';
import type { ItemControllerDeps } from './item-controller';

export type ProductControllerDeps = ItemControllerDeps & ProductServiceDeps;

/**
 * 商品情報連携の API の Controller クラスです（#5・#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ProductController {
  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: ProductControllerDeps) {}

  /**
   * リクエストのロガーを使う Service を作ります。
   *
   * @param c - リクエストのコンテキスト
   * @returns アイテムの Service と商品情報連携の Service
   */
  private services(c: Context<AppEnv>) {
    return {
      items: new ItemService({ ...this.deps, logger: c.get('logger') }),
      products: new ProductService(this.deps),
    };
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
   * 商品を検索してアイテムに紐付けます。
   *
   * @param c - リクエストのコンテキスト
   * @returns 商品情報を反映したアイテムの応答
   */
  async add(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createItemProduct'>;
    const { items, products } = this.services(c);
    const dto = new ItemProductAddDto(requireUserId(c), this.itemId(c), body.version);
    const vo = await new ItemProductAdd(items, products, this.deps.transactions).execute(dto);
    return c.json(ItemResponse.detail(vo));
  }

  /**
   * 商品情報の連携を解除します。
   *
   * @param c - リクエストのコンテキスト
   * @returns 成功の応答
   */
  async delete(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'deleteItemProduct'>;
    const { items, products } = this.services(c);
    const dto = new ItemProductDeleteDto(requireUserId(c), this.itemId(c), body.version);
    await new ItemProductDelete(items, products, this.deps.transactions).execute(dto);
    return c.json({ message: 'SUCCESS' });
  }
}
