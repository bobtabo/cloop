/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ConflictError } from '../../errors/conflict-error';
import type { SuggestionUserDto } from './dto/suggestion-user-dto';
import type { SuggestionService } from './suggestion-service';

/** 読んでから書くまでに提案結果が変わったときに、読み直す回数。 */
const REVERT_ATTEMPTS = 3;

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
   * 読んでから書くまでに、ほかの提案・再提案で提案結果が変わっていたら、読み直して戻し直します（新しい提案結果を古い値で上書きしない）。
   *
   * @param dto - 入力の DTO
   * @throws NotFoundError 提案結果がないとき
   */
  async execute(dto: SuggestionUserDto): Promise<void> {
    for (let attempt = 1; ; attempt += 1) {
      const set = await this.service.findSet(dto.userId);
      try {
        await this.service.replaceSet(dto.userId, set, { ...set, latest: set.initial });
        return;
      } catch (error) {
        if (!(error instanceof ConflictError) || attempt >= REVERT_ATTEMPTS) throw error;
      }
    }
  }
}
