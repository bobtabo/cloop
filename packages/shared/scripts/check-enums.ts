/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// OpenAPI（docs/api-spec/openapi.yml）の enum が、共通パッケージの区分値と一致するかを確かめる（#19・#56）。
// CI の「生成物・区分値の整合」から pnpm -r run check:enums で呼ばれる。
// 使い方: pnpm --filter @cloop/shared check:enums
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { parse } from 'yaml';

import { compareEnums, collectEnums } from './enum-check';

const specPath = fileURLToPath(new URL('../../../docs/api-spec/openapi.yml', import.meta.url));
const spec: unknown = parse(readFileSync(specPath, 'utf8'));

const errors = compareEnums(collectEnums(spec));
if (errors.length > 0) {
  console.error('OpenAPI の enum と区分値が一致しません:');
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}
console.log('OpenAPI の enum と区分値は一致しています。');
