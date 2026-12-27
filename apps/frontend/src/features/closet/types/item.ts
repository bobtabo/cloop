/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { components } from '@cloop/api';

/** 一覧の 1 件。 */
export type ItemSummary = components['schemas']['ItemSummary'];

/** アイテムの詳細。 */
export type Item = components['schemas']['Item'];

/** アイテムの属性（編集で送る項目）。 */
export type ItemAttributes = components['schemas']['ItemAttributes'];

/** 紐付けた商品情報。 */
export type ItemProduct = NonNullable<Item['product']>;

/** ほかの画面で選んだアイテム（提案の着用したい・避けたいアイテム、着用履歴のアイテムなど）。 */
export type PickedItem = Pick<ItemSummary, 'id' | 'name' | 'category' | 'image_url'>;
