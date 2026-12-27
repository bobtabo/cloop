/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ItemAttributes } from '../../../domain/item/entity/item';

/** 編集後の画像（既存の画像の ID か、新しくアップロードした画像のキー）。 */
export type ItemImageInput = { imageId: number } | { imageKey: string };

/**
 * アイテムの編集の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemUpdateDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param itemId - アイテム ID
   * @param attributes - アイテムの属性
   * @param images - 編集後の画像（既存の画像の ID・新しい画像のキー）の並び
   * @param version - 更新前のバージョン（楽観排他ロック）
   */
  constructor(
    readonly userId: number,
    readonly itemId: number,
    readonly attributes: ItemAttributes,
    /** 編集後の画像（並び順のとおり）。 */
    readonly images: readonly ItemImageInput[],
    readonly version: number,
  ) {}
}
