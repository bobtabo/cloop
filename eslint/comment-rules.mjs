/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

// コメントの書き方の決まり（AGENTS.md の「コメントの書き方」）を確かめる ESLint のルール

/** TSDoc で使ってよいタグ（行頭の @param など・文中の {@inheritDoc}、JavaScript の型注釈の @type） */
const ALLOWED_TAGS = ['param', 'returns', 'throws', 'author', 'inheritDoc', 'type'];

/** 参照のタグ（書かない） */
const REFERENCE_TAGS = ['see', 'link'];

/** ファイルコメント（この形のまま空行を残す）の目印 */
const FILE_HEADER = 'This is a program developed by BobTabo';

/**
 * TSDoc のブロックコメントかを返します。
 *
 * @param comment - コメント
 * @returns `/**` で始まる形なら true
 * @author satoshi.nagashiba@gmail.com
 */
const isDocComment = (comment) => comment.type === 'Block' && comment.value.startsWith('*');

/**
 * ブロックコメントの各行の本文（先頭の `*` を除いたもの）を返します。
 *
 * @param comment - ブロックコメント
 * @returns 行の本文と、ファイルの中の行番号の組の一覧
 * @author satoshi.nagashiba@gmail.com
 */
const docLines = (comment) =>
  comment.value.split('\n').map((line, index) => ({
    text: line.replace(/^\s*\*?\s?/, ''),
    line: comment.loc.start.line + index,
  }));

/**
 * 1 行の途中（後ろに文字が続く位置）に句点があるかを返します。
 * `` ` `` の中の句点は数えません。
 *
 * @param text - 行の本文
 * @returns 行の途中に句点があれば true
 * @author satoshi.nagashiba@gmail.com
 */
const hasPeriodInLine = (text) => {
  let code = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '`') code = !code;
    else if (char === '。' && !code && text.slice(index + 1).trim()) return true;
  }
  return false;
};

/**
 * 行コメントに句点を使わないこと（文末に付けない、行の途中の区切りは読点）を確かめるルールです。
 *
 * @author satoshi.nagashiba@gmail.com
 */
const noLineCommentPeriod = {
  meta: {
    type: 'suggestion',
    messages: {
      period: '行コメントの文末に句点（。）を付けません。',
      comma: '1 行の中の区切りには、句点（。）ではなく読点（、）を使います。',
    },
  },
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        if (comment.type !== 'Line') continue;
        if (/。\s*$/.test(comment.value)) context.report({ loc: comment.loc, messageId: 'period' });
        if (hasPeriodInLine(comment.value)) context.report({ loc: comment.loc, messageId: 'comma' });
      }
    },
  }),
};

/**
 * TSDoc の書き方（参照のタグ・説明の途中の空行・1 行 1 文）を確かめるルールです。
 *
 * @author satoshi.nagashiba@gmail.com
 */
const tsdocStyle = {
  meta: {
    type: 'suggestion',
    messages: {
      reference: 'TSDoc に @see・{@link} などの参照のタグを書きません。',
      tag: 'TSDoc で使うタグは @param・@returns・@throws・@author・{@inheritDoc} だけです。',
      blank: 'TSDoc の空行は、説明とタグの間の 1 行だけにします。',
      sentence: 'TSDoc は句点（。）で改行します（1 行 1 文）。1 行の中の区切りには読点（、）を使います。',
    },
  },
  create: (context) => ({
    Program: () => {
      for (const comment of context.sourceCode.getAllComments()) {
        if (!isDocComment(comment) || comment.value.includes(FILE_HEADER)) continue;
        const lines = docLines(comment);
        let code = false;
        let tagged = false;
        lines.forEach(({ text, line }, index) => {
          const loc = { start: { line, column: 0 }, end: { line, column: text.length } };
          if (text.includes('```')) code = !code;
          if (code) return;
          const tags = [...text.matchAll(/^@(\w+)|\{@(\w+)/g)].map((match) => match[1] ?? match[2]);
          for (const tag of tags) {
            if (REFERENCE_TAGS.includes(tag)) context.report({ loc, messageId: 'reference' });
            else if (!ALLOWED_TAGS.includes(tag)) context.report({ loc, messageId: 'tag' });
          }
          if (hasPeriodInLine(text)) context.report({ loc, messageId: 'sentence' });
          const inside = index > 0 && index < lines.length - 1;
          const previous = lines[index - 1]?.text ?? '';
          const next = lines[index + 1]?.text ?? '';
          // 空行は、説明の後・最初のタグの前の 1 行だけ
          if (inside && text === '' && !(previous && !tagged && next.startsWith('@'))) {
            context.report({ loc, messageId: 'blank' });
          }
          if (text.startsWith('@')) tagged = true;
        });
      }
    },
  }),
};

/** コメントの書き方のルールをまとめたプラグイン */
export default {
  rules: {
    'no-line-comment-period': noLineCommentPeriod,
    'tsdoc-style': tsdocStyle,
  },
};
