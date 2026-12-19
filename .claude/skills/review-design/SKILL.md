---
name: review-design
description: >-
  cloop の要件定義・基本設計の Issue をレビューする際に使う。「Issue #N をレビューして」
  「In review の Issue をレビューして」「返答を確認して」等の指示で使う。
  基本設計のみを対象とし、方針の矛盾・要件との不整合・実装を妨げる不足だけを修正必須として指摘する。
allowed-tools: Bash(gh issue view:*), Bash(gh issue list:*), Bash(gh project item-list:*), Bash(mktemp:*), Bash(cat:*)
---

# review-design

cloop の要件定義（`[機能要件]`）・基本設計（`[設計]`）の Issue をレビューする手順書。
GitHub Projects「cloop」（bobtabo、Project 番号 3）で In review になっている Issue が主な対象。

## レビューの基本方針

cloop の設計成果物は**基本設計のみ**とする。詳細設計は設計書として残さず、実装時に考える。
特に、アーキテクチャ設計や開発環境設計などの方式設計は大枠の方針を決めることが目的で、細かい実現方法までは決めない。

**設計の完了条件は、すべての実現方法が決まっていることではなく、実装者が迷わないための方針や仕様が決まっていること。**
方式設計はテンポよく終わらせる。設計を必要以上に詳細化させない。

レビューでは次を守る。

1. その Issue の本来の目的と責務を基準にレビューする。
2. 設計方針の矛盾、要件との不整合、実装に支障をきたす不足事項を中心に指摘する。
3. 実装時に判断できる事項は、原則として指摘対象にしない。
4. 他の設計 Issue で扱う事項は、その Issue の完了を妨げる理由にしない。
5. より良くするための提案と、修正必須の指摘を区別する。

### 指摘しないもの（例）

- ライブラリの選定（DI ライブラリ、認証ライブラリ、状態管理ライブラリ等）
- 設定ファイルの書き方（`.nvmrc`、`.coderabbit.yaml` のパス別設定等）
- トランザクション・エントリポイント等の内部実装の構成
- 実測しないと決められない数値（応答時間、容量上限等）
- 他の設計 Issue の担当範囲（「#24 で扱う」と書かれていれば十分）

### 要件定義 Issue の場合

要件に実装・設計の詳細を持ち込ませない。未決だが設計で決められる事項は、要件への追記ではなく
各 Issue の「設計時の検討事項」の候補として挙げる。「リスクを受容する」といった一文の追加も、設計で決められるなら求めない。

## 1. 対象 Issue を集める

```bash
set -euo pipefail
# In review の Issue 一覧（read:project スコープが必要。無ければ gh auth refresh -h github.com -s read:project）
# ステータスの絞り込みはサーバー側（--query）で行い、取得上限で対象が欠けないようにする
gh project item-list 3 --owner bobtabo --query 'status:"In review"' --limit 500 --format json \
  --jq '.items[] | "#\(.content.number)\t\(.content.title)"'
```

```bash
set -euo pipefail
NUM=9   # 必須: 対象 Issue 番号に置き換える
gh issue view "$NUM" --repo bobtabo/cloop --json title,body,comments \
  --jq '"# \(.title)\n\(.body)\n--- comments ---\n" + ([.comments[] | "[\(.author.login) \(.createdAt)] \(.body)"] | join("\n-----\n"))'
```

本文に画像（構成図等）がある場合は、取得して内容も確認する。
まず認証なしで取得し、失敗した場合だけ、`https://github.com/user-attachments/assets/` の画像に限って GitHub の認証トークンを付けて再試行する。
それ以外の URL にはトークンを付けない（Issue 本文の URL は誰でも書けるため、外部のサーバーにトークンを送らない）。

```bash
set -euo pipefail
URL="https://github.com/user-attachments/assets/xxxx"   # 必須: 本文の画像 URL
OUT=$(mktemp -d)/image.png
if ! curl -sSfL --proto '=https' -o "$OUT" "$URL"; then
  case "$URL" in
    https://github.com/user-attachments/assets/*)
      # リダイレクト先（ストレージの署名付き URL）にはトークンを引き継がない（curl の既定動作）
      curl -sSfL --proto '=https' -o "$OUT" -H "Authorization: token $(gh auth token)" "$URL" ;;
    *)
      echo "取得に失敗しました（GitHub の添付画像以外にはトークンを付けません）" >&2; exit 1 ;;
  esac
fi
echo "$OUT"   # Read ツールで開く
```

## 2. 照合する資料

| 資料 | 確認すること |
| --- | --- |
| 要件 Issue（#1〜#5） | 要件で決めた事項との不整合（例: 論理削除のみ、退会時は物理削除、ログインはソーシャルログインのみ） |
| 関連する設計 Issue | 方針の矛盾、担当範囲の重複・抜け |
| `README.md`（技術スタック・プロジェクト構成） | 確定済みの技術スタック・構成との不整合 |
| note の設計編記事（Issue 本文にリンクがある場合） | 記事の決定事項と Issue 本文のずれ |

Notion の開発ドキュメントは参照できない場合がある。参照できなかった場合は、その旨を報告に含める。

## 3. 指摘の書き方

- 【必須】と【提案】を見出しで明示する。
  - 【必須】: 方針の矛盾、要件との不整合、実装に支障をきたす不足のみ。
  - 【提案】: 対応しなくても完了を妨げないもの。
- 各指摘に「何が問題か」と「どう直せばよいか」を書く。根拠（どの Issue・資料のどこと食い違うか）を添える。
- 最後に完了の可否を書く（例: 「上記【必須】が反映されれば Done にしてよいと考えます。」「修正必須の指摘はありません。Done にしてよいと考えます。」）。
- 指摘が無い場合も、その旨を簡潔にコメントする。

コメントの形式:

```markdown
## レビュー（Claude Code）

（全体の評価を 1〜2 文）

### 【必須】1. <指摘の要約>
<内容と直し方>

### 【提案】2. <提案の要約>
<内容>

（完了の可否）
```

再レビュー（返答・修正後の確認）では見出しを `## 再レビュー（Claude Code）` とし、前回の指摘が反映されたかと、新たに見つかった問題だけを書く。

## 4. コメントの投稿

ユーザーから「Issue に直接コメントして」等の指示がある場合に投稿する。指示が無い場合は、会話で報告するに留める。

```bash
set -euo pipefail
NUM=9   # 必須: 対象 Issue 番号に置き換える
BODY_FILE=$(mktemp)
cat > "$BODY_FILE" <<'EOF'
## レビュー（Claude Code）

（プレースホルダーのまま投稿しない）
EOF
gh issue comment "$NUM" --repo bobtabo/cloop --body-file "$BODY_FILE"
```

## やってはいけないこと

- Issue 本文を編集する（本文の修正は Issue の担当者が行う）
- Project のステータスを変更する（Done にするかは人が判断する）
- 実装時に判断できる事項を【必須】にする
- 他の設計 Issue で扱う事項を理由に、完了を止める
