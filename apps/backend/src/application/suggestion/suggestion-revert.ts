/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { SuggestionUserDto } from './dto/suggestion-user-dto';
import type { SuggestionService } from './suggestion-service';

/**
 * 直前の提案結果を、初回の提案結果に戻す UseCase クラスです（AI は呼びません。#35「再提案・差し替え・元に戻す」）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionRevert {
  /**
   * コンストラクタです。
   *
   * @param service - 提案の Service
   */
  constructor(private readonly service: SuggestionService) {}

  /**
   * 直前の提案結果を、初回の提案結果に戻します。
   *
   * @param dto - 入力の DTO
   * @throws NotFoundError 提案結果がないとき
   */
  async execute(dto: SuggestionUserDto): Promise<void> {
    const set = await this.service.findSet(dto.userId);
    await this.service.replaceSet(dto.userId, { ...set, latest: set.initial });
  }
}
