/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 画像解析の登録の入力の DTO クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemAnalysisAddDto {
  /**
   * コンストラクタです。
   *
   * @param userId - ユーザー ID
   * @param imageKeys - 一時領域の画像のキー
   * @param requestId - リクエスト ID（ジョブのログに引き継ぐ）
   */
  constructor(
    readonly userId: number,
    /** 一時領域の画像のキー。 */
    readonly imageKeys: readonly string[],
    /** 登録した API のリクエスト ID（ワーカーのログを追えるようにする）。 */
    readonly requestId?: string,
  ) {}
}
