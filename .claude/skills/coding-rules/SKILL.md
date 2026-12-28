---
name: coding-rules
description: >-
  cloop の実装の決まり（ファイルの分け方・テストの置き場所・TSDoc・バックエンドの層の分け方など）を守って実装・レビューする際に使う。
  コードを書く・直す前、コミット・PR の前の自己点検、PR のレビューで使う。決まりの本文はルートの AGENTS.md にある。
allowed-tools: Bash(git:*), Bash(cat:*), Bash(grep:*), Bash(xargs:*), Bash(awk:*), Bash(perl:*), Bash(pnpm:*)
---

# coding-rules

決まりの本文は、リポジトリのルートの `AGENTS.md` だけに書いている（cubic・Codex・Claude Code・Devin で共通）。
この Skill には本文を書き写さない。必ず `AGENTS.md` を読んでから作業する。

## 1. 作業の前に読む

```bash
set -euo pipefail
cat AGENTS.md
```

変更するアプリ・パッケージに当てはまる節（「全体」「バックエンド」「Web・スマホ」）と、「Review guidelines」を確認する。

## 2. 実装するとき

`AGENTS.md` の決まりに従って書く（決まりの中身はここに書き写さない）。迷ったら次の節を読み直す。

- 新しいファイル・クラスを作るとき：「全体」の「ファイルの分け方」「テストの置き場所」「コメントの書き方」
- バックエンドの層・リポジトリ・詰め替え・エラー・外部への接続：「バックエンド」
- Web・スマホの画面・フック・型：「Web・スマホ」
- 関数・クラスが大きくなったとき：「全体」の「大きさの上限」
- 振る舞い・構成が変わったとき：「全体」の「ドキュメント」

## 3. コミット・PR の前に確かめる

次は決まりから外れた候補を機械的に拾うだけなので、出てきたものは `AGENTS.md` の例外に当たらないかを見て判断する。

```bash
set -euo pipefail
# index.ts に、再エクスポート以外の宣言（型・定数・関数・クラス）が無いか
git ls-files '*index.ts' ':!:**/generated/**' \
  | xargs grep -nE '^(export )?(default )?(async )?(const|let|var|function|class|abstract class|interface|enum|type [A-Za-z0-9_]+(<[^>]*>)? =)' || true

# 1 ファイルに複数のクラス・インタフェースが無いか（テストの偽物の詰め合わせは除く）
git ls-files '*.ts' '*.tsx' ':!:**/generated/**' ':!:**/tests/helpers/fakes.ts' ':!:**/tests/helpers/*-fakes.ts' \
  | xargs grep -cE '^(export )?(default )?(abstract )?(class|interface) ' | awk -F: '$2>1' || true

# src/ の中にテストが無いか
git ls-files '**/src/**/*.test.ts' '**/src/**/*.test.tsx' || true

# TSDoc の説明の途中に空行が無いか（空行は説明とタグの間だけ。ファイルコメントは除く）
git ls-files '*.ts' '*.tsx' '*.mjs' '*.js' ':!:**/generated/**' \
  | xargs perl -0ne 'while (/^[ \t]*\*[ \t]+([^@\s][^\n]*)\n[ \t]*\*[ \t]*\n[ \t]*\*[ \t]+([^@\s\/][^\n]*)$/mg) { print "$ARGV: $1\n" unless $2 =~ /^Copyright/ }' || true

# TSDoc に @see・{@link} などの参照のタグが無いか
git ls-files '*.ts' '*.tsx' '*.mjs' '*.js' ':!:**/generated/**' | xargs grep -nE '@see\b|\{@link' || true

# 行コメント（//）の文末に句点（。）が無いか
git ls-files '*.ts' '*.tsx' '*.mjs' '*.js' ':!:**/generated/**' | xargs grep -nE '^\s*//.*。\s*$' || true

# 100 ステップを超える関数・1000 ステップを超えるファイルが無いか（ESLint の max-lines-per-function・max-lines）
pnpm -s exec eslint . | grep -E 'max-lines' || true
```

## 4. レビューするとき

`AGENTS.md` の「Review guidelines」の観点で差分を見る。決まりから外れた指摘は、この PR で入ったものか、既存のものかを分けて書く（既存のものは、別の Issue にするよう提案する）。
