import type { Context } from 'hono';

import { ItemProductAddDto } from '../../application/usecase/product/dto/item-product-add-dto';
import { ItemProductDeleteDto } from '../../application/usecase/product/dto/item-product-delete-dto';
import { ItemProductAdd } from '../../application/usecase/product/item-product-add';
import { ItemProductDelete } from '../../application/usecase/product/item-product-delete';
import { ProductService, type ProductServiceDeps } from '../../application/usecase/product/product-service';
import { ItemService } from '../../application/usecase/item/item-service';
import type { AppEnv, BodyOf } from '../http/env';
import { requireUserId } from '../middleware/authenticate';
import { ItemResponse } from '../response/item-response';
import type { ItemControllerDeps } from './item-controller';

export type ProductControllerDeps = ItemControllerDeps & ProductServiceDeps;

/** 商品情報連携の API（#5・#35）。 */
export class ProductController {
  constructor(private readonly deps: ProductControllerDeps) {}

  private services(c: Context<AppEnv>) {
    return {
      items: new ItemService({ ...this.deps, logger: c.get('logger') }),
      products: new ProductService(this.deps),
    };
  }

  private itemId(c: Context<AppEnv>): number {
    return c.get('input').path.id as number;
  }

  async add(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'createItemProduct'>;
    const { items, products } = this.services(c);
    const dto = new ItemProductAddDto(requireUserId(c), this.itemId(c), body.version);
    const vo = await new ItemProductAdd(items, products, this.deps.transactions).execute(dto);
    return c.json(ItemResponse.detail(vo));
  }

  async delete(c: Context<AppEnv>) {
    const body = c.get('input').body as BodyOf<'deleteItemProduct'>;
    const { items, products } = this.services(c);
    const dto = new ItemProductDeleteDto(requireUserId(c), this.itemId(c), body.version);
    await new ItemProductDelete(items, products, this.deps.transactions).execute(dto);
    return c.json({ message: 'SUCCESS' });
  }
}
