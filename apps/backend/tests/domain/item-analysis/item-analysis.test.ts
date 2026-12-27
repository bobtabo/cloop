/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, expect, it } from 'vitest';

import { InvalidAiOutputError } from '../../../src/errors/invalid-ai-output-error';
import { cropBox, parseItemAnalysis } from '../../../src/domain/item-analysis';

const item = (overrides: Record<string, unknown> = {}) => ({
  name: 'ネイビーのテーラードジャケット',
  category: 'outer',
  color: 'navy',
  pattern: '無地',
  material: 'ウール',
  thickness: 'regular',
  size: null,
  brand: null,
  appearances: [{ image: 0, box_2d: [100, 200, 600, 700] }],
  best: 0,
  ...overrides,
});

describe('parseItemAnalysis', () => {
  it('AI の応答を、比率の矩形と代表を先頭にした検出結果にする', () => {
    const [detected] = parseItemAnalysis(
      {
        items: [
          item({
            appearances: [
              { image: 0, box_2d: [100, 200, 600, 700] },
              { image: 1, box_2d: [0, 0, 1000, 500] },
            ],
            best: 1,
          }),
        ],
      },
      2,
    );
    expect(detected).toEqual({
      name: 'ネイビーのテーラードジャケット',
      category: 'outer',
      color: 'navy',
      pattern: '無地',
      material: 'ウール',
      thickness: 'regular',
      size: null,
      brand: null,
      appearances: [
        { imageIndex: 1, box: { x: 0, y: 0, width: 0.5, height: 1 } },
        { imageIndex: 0, box: { x: 0.2, y: 0.1, width: 0.5, height: 0.5 } },
      ],
    });
  });

  it('検出 0 件は空の結果（失敗にしない）', () => {
    expect(parseItemAnalysis({ items: [] }, 1)).toEqual([]);
  });

  it('判定できない項目は null。空文字・上限を超える任意の項目も null にし、長すぎるアイテム名は切り詰める', () => {
    const [detected] = parseItemAnalysis(
      { items: [item({ color: null, pattern: '  ', brand: 'B'.repeat(101), name: `  ${'名'.repeat(120)}  ` })] },
      1,
    );
    expect(detected).toMatchObject({ color: null, pattern: null, brand: null });
    expect(detected!.name).toHaveLength(100);
  });

  it.each([
    ['items が無い', {}],
    ['区分値にないカテゴリー', { items: [item({ category: 'hat' })] }],
    ['区分値にないカラー', { items: [item({ color: 'ivory' })] }],
    ['区分値にない厚さ', { items: [item({ thickness: 'very_thick' })] }],
    ['アイテム名が無い', { items: [item({ name: ' ' })] }],
    ['送っていない画像の番号', { items: [item({ appearances: [{ image: 2, box_2d: [0, 0, 10, 10] }] })] }],
    ['範囲の外の矩形', { items: [item({ appearances: [{ image: 0, box_2d: [0, 0, 1001, 10] }] })] }],
    ['幅の無い矩形', { items: [item({ appearances: [{ image: 0, box_2d: [0, 10, 100, 10] }] })] }],
    ['写っている場所が無い', { items: [item({ appearances: [] })] }],
    ['代表の番号が範囲の外', { items: [item({ best: 1 })] }],
  ])('%s は InvalidAiOutputError（一時的な失敗。再試行する）', (_, output) => {
    expect(() => parseItemAnalysis(output, 2)).toThrow(InvalidAiOutputError);
  });
});

describe('cropBox', () => {
  it('矩形の幅・高さの 5% の余白を足し、画像の範囲に収める', () => {
    expect(cropBox({ x: 0.2, y: 0.2, width: 0.4, height: 0.2 })).toEqual({
      x: expect.closeTo(0.18, 10) as number,
      y: expect.closeTo(0.19, 10) as number,
      width: expect.closeTo(0.44, 10) as number,
      height: expect.closeTo(0.22, 10) as number,
    });
    expect(cropBox({ x: 0, y: 0.5, width: 1, height: 0.5 })).toEqual({
      x: 0,
      y: expect.closeTo(0.475, 10),
      width: 1,
      height: expect.closeTo(0.525, 10),
    });
  });
});
