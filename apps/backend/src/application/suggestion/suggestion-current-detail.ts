/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SuggestionSetDetail } from '../../domain/suggestion';
import type { SuggestionUserDto } from './dto/suggestion-user-dto';
import type { SuggestionService } from './suggestion-service';

/**
 * 本人の提案結果（初回と直前の 1 組）を取得する UseCase クラスです。
 *
 * 提案した後に削除・変更されたアイテムがあるため、いまのアイテムで確かめてから返します（#23・#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionCurrentDetail {
  /**
   * コンストラクタです。
   *
   * @param service - 提案の Service
   */
  constructor(private readonly service: SuggestionService) {}

  /**
   * 本人の提案結果を取得します。
   *
   * @param dto - 入力の DTO
   * @returns 提案結果（代表画像は署名付き URL）
   * @throws NotFoundError 提案結果がないとき
   */
  async execute(dto: SuggestionUserDto): Promise<SuggestionSetDetail> {
    const set = await this.service.findSet(dto.userId);
    const owned = await this.service.ownedItems(dto.userId);
    return this.service.toDetail(this.service.verify(set, owned));
  }
}
