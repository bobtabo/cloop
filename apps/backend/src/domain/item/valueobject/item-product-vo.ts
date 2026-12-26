import type { ExternalService } from '@cloop/shared';

import { assign } from '../../../support/mappers/assign';

/** 詳細に載せる商品情報（紐付けた商品の、表示する項目だけ）。 */
export class ItemProductVo {
  readonly service!: ExternalService;
  readonly productName!: string;
  readonly price!: number | null;
  readonly shopName!: string | null;
  /** 商品ページの URL。 */
  readonly url!: string;
  readonly fetchedAt!: Date;

  constructor(fields: Omit<ItemProductVo, never>) {
    assign(this, fields);
  }
}
