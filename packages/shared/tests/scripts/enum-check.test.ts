/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { collectEnums, compareEnums, enumByName } from '../../scripts/enum-check';

const spec = (properties: Record<string, unknown>, parameters: unknown[] = []) => ({
  paths: { '/items': { get: { parameters } } },
  components: { schemas: { Provider: { type: 'string', enum: ['google', 'line', 'amazon'] }, Item: { properties } } },
});

// すべての区分値を正しく含む最小の仕様
const validProperties = (): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(enumByName)
      .filter(([name]) => name !== 'Provider')
      .map(([name, definition]) => [name, { type: 'string', enum: [...definition.codes, null] }]),
  );

describe('collectEnums', () => {
  it('プロパティ・パラメーター・スキーマの enum を項目名つきで集める', () => {
    const found = collectEnums(
      spec({ color: { enum: ['white'] } }, [
        { name: 'categories', in: 'query', schema: { type: 'array', items: { enum: ['tops'] } } },
      ]),
    );
    expect(found.enums.map((item) => item.name).sort()).toEqual(['Provider', 'categories', 'color']);
    expect(found.missing).toEqual([]);
  });
});

describe('compareEnums', () => {
  it('一致していればエラーがない（null は除く）', () => {
    expect(compareEnums(collectEnums(spec(validProperties())))).toEqual([]);
  });

  it('OpenAPI に足りないコード・余分なコードを報告する', () => {
    const properties = validProperties();
    properties.thickness = { enum: ['thin', 'regular', 'extra_thick'] };
    const errors = compareEnums(collectEnums(spec(properties)));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('OpenAPI に無い: thick');
    expect(errors[0]).toContain('区分値に無い: extra_thick');
  });

  it('OpenAPI に見つからない区分値を報告する', () => {
    const properties = validProperties();
    delete properties.lifestyle;
    expect(compareEnums(collectEnums(spec(properties)))).toEqual(['OpenAPI に lifestyle の enum が見つかりません']);
  });

  it('区分値に対応する項目に enum が無ければ報告する（ほかの項目に同じ区分値があっても）', () => {
    const properties = { ...validProperties(), Other: { properties: { color: { type: 'string' } } } };
    const errors = compareEnums(collectEnums(spec(properties)));
    expect(errors).toEqual(['components.schemas.Item.properties.Other.properties.color（color）: enum がありません']);
  });

  it('$ref で区分値を参照する項目・パラメーターは enum が無くてよい', () => {
    const properties = { ...validProperties(), provider: { $ref: '#/components/schemas/Provider' } };
    const parameters = [{ name: 'region', in: 'query', schema: { $ref: '#/components/schemas/Region' } }];
    expect(compareEnums(collectEnums(spec(properties, parameters)))).toEqual([]);
  });

  it('パラメーターに enum が無ければ報告する', () => {
    const parameters = [{ name: 'scenes', in: 'query', schema: { type: 'array', items: { type: 'string' } } }];
    expect(compareEnums(collectEnums(spec(validProperties(), parameters)))).toEqual([
      'paths./items.get.parameters.0（scenes）: enum がありません',
    ]);
  });

  it('対応表にない項目名の enum は照合しない', () => {
    const properties = { ...validProperties(), sort: { enum: ['created_at'] } };
    expect(compareEnums(collectEnums(spec(properties)))).toEqual([]);
  });

  it('リポジトリの OpenAPI と区分値が一致している', () => {
    const path = fileURLToPath(new URL('../../../../docs/api-spec/openapi.yml', import.meta.url));
    expect(compareEnums(collectEnums(parse(readFileSync(path, 'utf8'))))).toEqual([]);
  });
});
