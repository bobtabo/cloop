import type { Category, Color, DateString, ExternalService, Thickness } from '@cloop/shared';

/** 詳細に載せる商品情報。 */
export type ItemDetailProduct = {
  service: ExternalService;
  productName: string;
  price: number | null;
  shopName: string | null;
  url: string;
  fetchedAt: Date;
};

/** アイテムの詳細（詳細・登録の応答。画像は表示用の URL、商品情報・着用の集計を含む）。 */
export class ItemDetailVo {
  readonly id: number;
  readonly name: string;
  readonly category: Category;
  readonly color: Color | null;
  readonly pattern: string | null;
  readonly material: string | null;
  readonly thickness: Thickness | null;
  readonly size: string | null;
  readonly brand: string | null;
  readonly purchasePrice: number | null;
  readonly purchaseDate: DateString | null;
  readonly purchaseShop: string | null;
  readonly memo: string | null;
  readonly isFavorite: boolean;
  /** 表示順（先頭が代表画像）。 */
  readonly images: readonly { id: number; url: string }[];
  readonly product: ItemDetailProduct | null;
  /** 最終着用日（着用履歴から集計）。 */
  readonly lastWornOn: DateString | null;
  readonly wearCount: number;
  readonly version: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(fields: Omit<ItemDetailVo, never>) {
    this.id = fields.id;
    this.name = fields.name;
    this.category = fields.category;
    this.color = fields.color;
    this.pattern = fields.pattern;
    this.material = fields.material;
    this.thickness = fields.thickness;
    this.size = fields.size;
    this.brand = fields.brand;
    this.purchasePrice = fields.purchasePrice;
    this.purchaseDate = fields.purchaseDate;
    this.purchaseShop = fields.purchaseShop;
    this.memo = fields.memo;
    this.isFavorite = fields.isFavorite;
    this.images = fields.images;
    this.product = fields.product;
    this.lastWornOn = fields.lastWornOn;
    this.wearCount = fields.wearCount;
    this.version = fields.version;
    this.createdAt = fields.createdAt;
    this.updatedAt = fields.updatedAt;
  }
}
