/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ExternalService } from '@cloop/shared';

import type { ItemProductCondition } from '../../domain/item/condition/item-product-condition';
import { ItemProduct } from '../../domain/item/entity/item-product';
import type { ItemProductRepository } from '../../domain/item/repository/item-product-repository';
import { itemProducts } from '../model';
import { columnValues } from '../../support/repositories/column-values';
import { conditionWhere } from '../../support/repositories/condition-where';
import type { DrizzleTransactionRunner } from './drizzle-transaction-runner';
import { enumOf } from '../../support/enums/enum-guard';

/**
 * アイテムに紐付けた商品情報（item_products）の DB の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleItemProductRepository implements ItemProductRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクションの実行
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまのクエリの投げ先を返します（トランザクションの中なら同じトランザクション）。
   *
   * @returns クエリの投げ先
   */
  private get db() {
    return this.transactions.executor();
  }

  /**
   * {@inheritDoc ItemProductRepository.findById}
   */
  async findById(condition: ItemProductCondition): Promise<ItemProduct | null> {
    const [row] = await this.db.select().from(itemProducts).where(conditionWhere(itemProducts, condition)).limit(1);
    return row
      ? new ItemProduct({ ...row, service: enumOf(ExternalService, row.service, 'item_products.service') })
      : null;
  }

  /**
   * {@inheritDoc ItemProductRepository.save}
   */
  async save(product: ItemProduct): Promise<void> {
    const values = columnValues(itemProducts, product, []);
    const { itemId: _itemId, ...changes } = values;
    await this.db.insert(itemProducts).values(values).onDuplicateKeyUpdate({ set: changes });
  }

  /**
   * {@inheritDoc ItemProductRepository.deleteByCondition}
   */
  async deleteByCondition(condition: ItemProductCondition): Promise<void> {
    await this.db.delete(itemProducts).where(conditionWhere(itemProducts, condition));
  }
}
