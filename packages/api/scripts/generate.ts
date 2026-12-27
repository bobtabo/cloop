/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// OpenAPI（docs/api-spec/openapi.yml）から、API の型と入力の検証のルールを作る（#19・#127）。
// 生成物（src/generated）はコミットし、CI の「生成物・区分値の整合」で最新かを確かめる（#56）。
// 使い方: pnpm --filter @cloop/api generate
import { writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import openapiTS, { astToString } from 'openapi-typescript';
import { format, resolveConfig } from 'prettier';
import { parse } from 'yaml';

import { buildRules } from './rules';

const root = new URL('../../../', import.meta.url);
const specUrl = new URL('docs/api-spec/openapi.yml', root);
const outDir = new URL('../src/generated/', import.meta.url);

const HEADER = '// このファイルは pnpm --filter @cloop/api generate で生成する。手で修正しない。\n\n';

/**
 * 生成したソースを、src/generated に書き出します。
 *
 * @param name - ファイル名
 * @param source - ソースの文字列
 */
async function write(name: string, source: string): Promise<void> {
  const path = fileURLToPath(new URL(name, outDir));
  const options = (await resolveConfig(path)) ?? {};
  writeFileSync(path, await format(HEADER + source, { ...options, filepath: path }));
  console.log(`生成しました: packages/api/src/generated/${name}`);
}

const spec: unknown = parse(await readFile(specUrl, 'utf8'));

// API の型（paths・components・operations）
const ast = await openapiTS(specUrl, { alphabetize: false });
await write('schema.ts', astToString(ast));

// 入力の検証のルール
const rules = buildRules(spec);
await write(
  'rules.ts',
  [
    "import type { OperationRules, SchemaRule } from '../validation/types';",
    '',
    '/** components.schemas の検証のルール。 */',
    `export const schemas: Record<string, SchemaRule> = ${JSON.stringify(rules.schemas)};`,
    '',
    '/** operationId ごとのパラメーター・本文の検証のルール。 */',
    `export const operations = ${JSON.stringify(rules.operations)} satisfies Record<string, OperationRules>;`,
    '',
  ].join('\n'),
);
