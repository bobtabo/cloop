/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describe, it } from 'node:test';

import { RuleTester } from 'eslint';

import commentRules from '../../eslint/comment-rules.mjs';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester();

tester.run('no-line-comment-period', commentRules.rules['no-line-comment-period'], {
  valid: [
    '// 文末に句点を付けない',
    '// 1 行の中の区切りは読点、続きの文',
    '// コードの中の `a。b` は構いません',
    '/** ヘッダーは句点を付けてよい。 */',
  ],
  invalid: [
    { code: '// 文末に句点を付けた。', errors: [{ messageId: 'period' }] },
    { code: '// 行の途中に句点。続きの文', errors: [{ messageId: 'comma' }] },
  ],
});

tester.run('tsdoc-style', commentRules.rules['tsdoc-style'], {
  valid: [
    '/**\n * 1 つ目の文です。\n * 2 つ目の文です。\n *\n * @param a - 値\n */',
    '/** 括弧の中の区切り（秒、#24）は読点にします。 */',
    '/** `a。b` のコードの中の句点も区切りにしません。 */',
    '/**\n * 説明です。\n *\n * @param a - 値\n * @returns 結果\n * @throws NotFoundError ないとき\n * @author 名前\n */',
    '/** {@inheritDoc Repository.find} */',
    "/** @type {import('jest').Config} */",
    '/**\n * This is a program developed by BobTabo.\n *\n * Copyright (c) 2026 BobTabo. All Rights Reserved.\n */',
  ],
  invalid: [
    { code: '/** 1 つ目の文です。2 つ目の文です。 */', errors: [{ messageId: 'sentence' }] },
    { code: '/** 括弧の中の句点（秒。#24）も区切りにしません。 */', errors: [{ messageId: 'sentence' }] },
    { code: '/**\n * 1 つ目の文です。\n *\n * 2 つ目の文です。\n */', errors: [{ messageId: 'blank' }] },
    { code: '/**\n * 説明です。\n * @see other\n */', errors: [{ messageId: 'reference' }] },
    { code: '/** {@link other} を使います。 */', errors: [{ messageId: 'reference' }] },
    { code: '/**\n * 説明です。\n *\n * @param a - 値\n *\n * @returns 結果\n */', errors: [{ messageId: 'blank' }] },
    {
      code: '/**\n * 説明です。\n *\n *\n * @param a - 値\n */',
      errors: [{ messageId: 'blank' }, { messageId: 'blank' }],
    },
    { code: '/**\n * 説明です。\n *\n * @example 例\n */', errors: [{ messageId: 'tag' }] },
  ],
});
