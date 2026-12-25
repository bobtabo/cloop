import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { collectEnums, compareEnums, enumByName } from './enum-check';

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
    expect(found.map((item) => item.name).sort()).toEqual(['Provider', 'categories', 'color']);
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

  it('対応表にない項目名の enum は照合しない', () => {
    const properties = { ...validProperties(), sort: { enum: ['created_at'] } };
    expect(compareEnums(collectEnums(spec(properties)))).toEqual([]);
  });

  it('リポジトリの OpenAPI と区分値が一致している', () => {
    const path = fileURLToPath(new URL('../../../docs/api-spec/openapi.yml', import.meta.url));
    expect(compareEnums(collectEnums(parse(readFileSync(path, 'utf8'))))).toEqual([]);
  });
});
