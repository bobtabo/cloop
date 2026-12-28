---
name: coding-rules
description: >-
  cloop の実装の決まり（ファイルの分け方・テストの置き場所・TSDoc・バックエンドの層の分け方など）を守って実装・レビューする際に使う。
  コードを書く・直す前、コミット・PR の前の自己点検、PR のレビュー指摘への対応で使う。決まりの本文はルートの AGENTS.md にある。
---

# coding-rules

> `.claude/skills/` は Claude Code 用の Skill。Devin は `.devin/skills/` の Skill に従う。

決まりの本文は、リポジトリのルートの `AGENTS.md` だけに書いている（cubic・Codex・Claude Code・Devin で共通）。
この Skill には本文を書き写さない。必ず `AGENTS.md` を読んでから作業する。

## 1. 作業の前に読む

```bash
set -euo pipefail
cat AGENTS.md
```

変更するアプリ・パッケージに当てはまる節（「全体」「バックエンド」「Web・スマホ」）と、「Review guidelines」を確認する。

## 2. 実装するとき

- 新しいクラス・インタフェースは、それだけを持つファイルに置き、ファイル名をその名前にする
- `index.ts` には再エクスポートだけを書く。型・定数・関数を足すときは、責務が分かる名前のファイルに置いて再エクスポートする
- テストは `tests/` の、`src/` と同じ構成の場所に置く
- ファイルコメントと TSDoc（`@param`・`@returns`・`@author`、実装の `{@inheritDoc}`）を付ける
- バックエンドでは、リポジトリにコンディションを 1 つ渡す・詰め替えを一発で行う・エラーのクラスの置き場所・Infrastructure の分け方を守る
- 振る舞い・構成が変わったら、影響する `README.md` を同じ PR で直す

## 3. コミット・PR の前に確かめる

次は決まりから外れた候補を機械的に拾うだけなので、出てきたものは `AGENTS.md` の例外に当たらないかを見て判断する。

```bash
set -euo pipefail
# index.ts に、再エクスポート以外の宣言（型・定数・関数・クラス）が無いか
git ls-files '*index.ts' ':!:**/generated/**' \
  | xargs grep -nE '^(export )?(default )?(async )?(const|let|var|function|class|abstract class|interface|enum|type [A-Za-z0-9_]+(<[^>]*>)? =)' || true

# 1 ファイルに複数のクラス・インタフェースが無いか（テストの偽物の詰め合わせは除く）
git ls-files '*.ts' '*.tsx' ':!:**/generated/**' ':!:**/tests/helpers/*fakes.ts' \
  | xargs grep -cE '^(export )?(abstract )?(class|interface) ' | awk -F: '$2>1' || true

# src/ の中にテストが無いか
git ls-files '**/src/**/*.test.ts' '**/src/**/*.test.tsx' || true
```

## 4. レビューするとき

`AGENTS.md` の「Review guidelines」の観点で差分を見る。決まりから外れた指摘は、この PR で入ったものか、既存のものかを分けて書く（既存のものは、別の Issue にするよう提案する）。
