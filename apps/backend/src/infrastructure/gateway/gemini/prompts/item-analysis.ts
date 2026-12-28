/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// 画像解析のプロンプト（#35「プロンプトのバージョン管理」）
// 変更したら版を上げる（呼び出しのログに版を出し、出力の品質の変化と結び付けて追えるようにする）
// 送る情報は #50 のとおり（ユーザー ID・メールアドレス・プロバイダーの識別子は送らない）

import { Category, Color, Thickness } from '@cloop/shared';

export const ITEM_ANALYSIS_PROMPT_VERSION = 'item-analysis/1';

/**
 * 区分値の定義を、プロンプトに載せる選択肢の文字列にします。
 *
 * @param definition - 区分値の定義
 * @returns 選択肢の文字列
 */
const choices = (definition: { items: readonly { code: string; label: string }[] }) =>
  definition.items.map((item) => `${item.code}（${item.label}）`).join('、');

/** システムの指示。 */
export const ITEM_ANALYSIS_INSTRUCTION = `あなたは服の登録を手伝うアシスタントです。
送られた画像（0 から番号を振った複数の画像）に写っている服・靴・バッグ・帽子などの身に着けるアイテムを検出し、アイテムごとの情報を JSON で返してください。

# 検出
- 人・顔・背景・家具など、身に着けるアイテムでないものは含めない。
- 同じアイテムが複数の画像に写っている場合は、1 つのアイテムとしてまとめ、写っている場所をすべて appearances に入れる。
- appearances の image は画像の番号、box_2d は [上, 左, 下, 右] の矩形（画像の幅・高さを 1000 とした 0〜1000 の整数）。アイテム全体が入るようにする。
- best は、そのアイテムがいちばん大きく・はっきり写っている appearances の番号（0 から）。
- アイテムが写っていなければ、items を空の配列にする。

# 属性
- name：アイテム名（日本語。色と種類が分かる短い名前。例：ネイビーのテーラードジャケット）。必ず返す。
- category：${choices(Category)} から、いちばん近いものを必ず 1 つ選ぶ。
- color：${choices(Color)} から選ぶ。複数の色が同じくらい使われていれば multi。判定できなければ null。
- pattern：柄（日本語。例：無地・ストライプ・チェック・ボーダー・花柄）。判定できなければ null。
- material：素材（日本語。例：コットン・ウール・デニム・レザー）。判定できなければ null。
- thickness：生地の厚さ。${choices(Thickness)} から選ぶ。判定できなければ null。
- size：サイズ。タグが写っていて読み取れた場合だけ返す（例：M・38・26.5cm）。それ以外は null。
- brand：ブランド。ロゴ・タグがはっきり読み取れた場合だけ返す。推測しない。それ以外は null。
- 推測に自信がない値は null にする。値をでっち上げない。`;

/**
 * 応答の JSON Schema（構造化出力）。
 * 区分値は列挙で渡し、選択肢以外を返させない。
 */
export const ITEM_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          category: { type: 'string', enum: [...Category.codes] },
          color: { type: ['string', 'null'], enum: [...Color.codes, null] },
          pattern: { type: ['string', 'null'] },
          material: { type: ['string', 'null'] },
          thickness: { type: ['string', 'null'], enum: [...Thickness.codes, null] },
          size: { type: ['string', 'null'] },
          brand: { type: ['string', 'null'] },
          appearances: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              properties: {
                image: { type: 'integer', minimum: 0 },
                box_2d: {
                  type: 'array',
                  minItems: 4,
                  maxItems: 4,
                  items: { type: 'integer', minimum: 0, maximum: 1000 },
                },
              },
              required: ['image', 'box_2d'],
            },
          },
          best: { type: 'integer', minimum: 0 },
        },
        required: [
          'name',
          'category',
          'color',
          'pattern',
          'material',
          'thickness',
          'size',
          'brand',
          'appearances',
          'best',
        ],
      },
    },
  },
  required: ['items'],
} as const;
