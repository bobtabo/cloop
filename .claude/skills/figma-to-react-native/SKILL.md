---
name: figma-to-react-native
description: >-
  Figma Make が生成した Web 向けの React コードを、cloop のスマホアプリ（React Native / Expo）の画面に変換する際に使う。
  「Figma Make のコードを React Native にして」「このデザインをスマホアプリの画面にして」等の指示で使う。
  画面の分割、共通コンポーネント化、デザインの統一までを行う。
allowed-tools: Bash(git:*), Bash(rg:*), Bash(ls:*), Bash(find:*), Bash(mktemp:*)
---

# figma-to-react-native

Figma Make の生成コード（Web 向け React。Tailwind CSS や Web 用 UI ライブラリを含む）を、
`apps/mobile`（React Native / Expo、Expo Router）の画面に変換する手順書。
生成コードは**見た目と構成の参考**として扱い、そのまま移植しない。

アーキテクチャの正は Issue #17（スマホアプリアーキテクチャ）。画面構成は #41、デザインシステムは #42、
共通 UI / UX は #43 で扱う。食い違う場合はそれらの Issue を優先する。

## 大前提

- アプリにまだ無いライブラリ（スタイリング、アイコン、UI キット等）を勝手に導入しない。
  必要な場合は候補と理由を挙げてユーザーに確認する。
- 生成コードに含まれる Web 専用のライブラリ（Radix UI、shadcn/ui、react-router、DOM を操作するもの等）は持ち込まない。
- 生成コードのファイルをリポジトリにそのままコミットしない。

## 1. 生成コードを受け取る

- ユーザーから受け取った生成コード（ダウンロードしたファイル一式、または貼り付けたコード）は、作業用の一時ディレクトリに置く。
- 対応する Figma の画面のスクリーンショットがあれば一緒にもらい、変換後の見た目の比較に使う。

作業用ディレクトリを作る:

```bash
mktemp -d   # 表示されたパスに生成コードを展開する
```

展開した後、同じパスを指定してファイルを一覧にする（ここで新しいディレクトリを作らない）:

```bash
set -euo pipefail
WORK=/path/to/work   # 必須: 上で作成し、生成コードを展開したパスに置き換える
find "$WORK" -type f \( -name '*.tsx' -o -name '*.ts' -o -name '*.jsx' -o -name '*.js' -o -name '*.css' \) \
  -not -path '*/node_modules/*' | sort
```

## 2. 棚卸しする

変換前に、生成コードの中身を一覧にしてユーザーと認識を揃える。

| 確認すること | 内容 |
| --- | --- |
| 画面 | どのファイルが 1 画面か。Expo Router のどのルート（`src/app/...`）に対応させるか |
| 機能 | どの feature（`src/features/<feature>/`）に属するか（クローゼット、コーディネート提案 等） |
| 繰り返し出る UI | 複数画面で使うボタン・カード・ヘッダー等。共通コンポーネントの候補 |
| ダミーデータ | 生成コードに直書きされたサンプルデータ。画面から切り離す対象 |
| 色・余白・文字 | 使われている色・フォントサイズ・余白の値。デザインの統一の対象 |
| Web 専用の要素 | hover、CSS アニメーション、`position: fixed` 等、そのままでは使えないもの |
| 端末の見た目の再現 | 端末の外枠、作り物のステータスバー（時刻・電波・電池）、ホームインジケーター。スマホの見た目にしたカンプから生成すると含まれる。**移植しない** |

既存の `apps/mobile` を先に確認し、同じ役割のコンポーネントがあればそれを使う。

```bash
set -euo pipefail
ls apps/mobile/src/features apps/mobile/src/shared 2>/dev/null || echo "まだ無い"
rg -n "export (default )?function" apps/mobile/src/shared --glob '*.tsx' 2>/dev/null || true
```

## 3. 要素を置き換える

| Web（生成コード） | React Native / Expo |
| --- | --- |
| `div` / `section` / `header` 等 | `View` |
| `p` / `span` / `h1`〜`h6` | `Text`（**文字は必ず `Text` の中に置く**） |
| `img` | `Image`（アプリで採用している画像コンポーネントに合わせる） |
| `button` / `onClick` | `Pressable` / `onPress` |
| `input` / `textarea` | `TextInput` |
| 縦に長い画面 | `ScrollView` |
| 件数が増える一覧（アイテム一覧、履歴等） | `FlatList`（`ScrollView` + `map` にしない） |
| `a` / react-router のリンク | Expo Router の `Link` / `router` |
| CSS Grid | `flexDirection` と `flexWrap` で組み直す |
| hover | 無い。押下中の見た目が必要なら `Pressable` の `pressed` で表す |

あわせて確認すること:

- 画面の上下は Safe Area を考慮する（ノッチ、ホームインジケーター）。
- 生成コードの端末の外枠・作り物のステータスバー・ホームインジケーターは移植しない。
  ステータスバーは OS の表示（`expo-status-bar`）、上下の余白は Safe Area に任せる（#67）。
- 入力欄がある画面は、キーボードで隠れないようにする。
- iOS と Android で見た目が変わる要素（影、フォント等）を確認する。

## 4. スタイルを移す

- スタイリングの手段（`StyleSheet`、Tailwind 系のライブラリ等）は、`apps/mobile` で採用済みのものに合わせる。
  まだ決まっていない場合は、勝手に決めずにユーザーに確認する。
- 生成コードの Tailwind クラスや CSS の値を、そのまま個別の値として散らさない。次の「6. デザインを統一する」で共通の値にまとめる。

## 5. 画面を分割する

Issue #17 の構成（Feature-Based + Custom Hooks）に合わせて分割する。

| 置き場所 | 置くもの |
| --- | --- |
| `src/app/...` | ルーティングのみ。画面コンポーネントを呼び出すだけにする |
| `src/features/<feature>/components/` | その機能の画面・部品 |
| `src/features/<feature>/hooks/` | 状態管理・画面ロジック（入力値、ボタン押下時の処理等） |
| `src/features/<feature>/types/` | 画面で扱うデータの型 |
| `src/shared/` | 複数の機能で使う共通コンポーネント |

- コンポーネントにはなるべくロジックを持たせない。生成コード内の `useState` や処理は hooks に移す。
- ダミーデータは画面から切り離す。API がまだ無い場合は、hooks が返す仮データとして置き、型を先に決める。
- 複数画面で同じ UI が出てきたら、共通コンポーネントにまとめる。1 画面でしか使わないものは無理に共通化しない。

## 6. デザインを統一する

- 色・フォントサイズ・余白・角丸などの値は、共通の定義（デザイントークン）を参照する。
  デザインシステム（Issue #42）で定義済みならそれに従う。
- 未定義の場合は、生成コードから使われている値を集めて候補の一覧を作り、ユーザーに確認してから定義する。
  画面ごとに微妙に違う値（`#333` と `#323232` 等）は、同じ値に寄せる候補として挙げる。
- 既存画面と同じ役割の部品（ボタン、カード等）は、既存のコンポーネントに揃える。

## 7. 確認する

- 実機またはシミュレーターで表示し、Figma のスクリーンショットと見比べる。iOS と Android の両方で確認する。
- 型チェックと Lint を実行する（コマンドは `apps/mobile` の `package.json` を確認する）。
- 変換で見た目や動きを変えた箇所（Web 専用の表現を置き換えた等）は、一覧にしてユーザーに報告する。

## やってはいけないこと

- 生成コードをそのまま `apps/mobile` にコピーする
- Web 専用のライブラリを `apps/mobile` の依存に追加する
- 確認なしにスタイリングやアイコン等のライブラリを導入する
- 画面ごとに色や余白の値を直書きする
