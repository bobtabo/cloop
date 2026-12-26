<p align="center">
<a href="https://www.mysql.com/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mysql/mysql-original.svg" height="72" alt="MySQL"></a>
&nbsp;&nbsp;
<a href="https://orm.drizzle.team/" target="_blank"><img src="https://cdn.simpleicons.org/drizzle" height="72" alt="Drizzle ORM"></a>
</p>

<p align="center">
<a href="https://dbml.dbdiagram.io/"><img src="https://img.shields.io/badge/DBML-%40dbml%2Fcore_13.1-2D6CDF" alt="DBML @dbml/core 13.1"></a>
<a href="https://www.mysql.com/"><img src="https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql&logoColor=white" alt="MySQL 8.4"></a>
<a href="https://orm.drizzle.team/"><img src="https://img.shields.io/badge/Drizzle_ORM-0.45-C5F74F?logo=drizzle&logoColor=black" alt="Drizzle ORM 0.45"></a>
</p>

cloop の **データベース設計** の正本です。<br/>
テーブル構造を **DBML** で記述し、ER 図・テーブル定義書・Drizzle ORM のスキーマ・マイグレーションをここから生成します。

> [!NOTE]
> 現在は設計段階です。`schema.dbml` は画面（モック）と要件から起こした初版で、[#20](https://github.com/bobtabo/cloop/issues/20) で見直します。<br/>
> 仕組みの設計は [#22](https://github.com/bobtabo/cloop/issues/22)、テーブル構造の設計は [#20](https://github.com/bobtabo/cloop/issues/20) で行います。

## :file_folder: ディレクトリ構成

```text
docs/database/
├── schema.dbml        # DBML（データベース設計の正本）
└── README.md          # 記述規約・生成手順
```

DBML から生成するコードは、データベースを使用するバックエンドに置きます。

| 生成物 | 配置 |
|:---|:---|
| Drizzle ORM のモデル（1 テーブル 1 ファイル・`index.ts` で再エクスポート） | `apps/backend/src/infrastructure/model/` |
| マイグレーション SQL | `apps/backend/drizzle/` |
| 変換スクリプト（DBML → Drizzle ORM のモデル） | `apps/backend/scripts/dbml-to-drizzle.mjs` |

## :arrows_counterclockwise: 生成の流れ

```mermaid
flowchart TD
    A[docs/database/schema.dbml] --> B[dbdiagram.io / ER 図]
    A --> C[dbdocs.io / テーブル定義書]
    A --> D["変換スクリプト（@dbml/core）"]
    D --> E[apps/backend の Drizzle ORM のスキーマ]
    E --> F[Drizzle Kit generate / マイグレーション SQL]
    F --> G[Drizzle Kit migrate]
```

- 変更は DBML から行います。生成したスキーマ・マイグレーションは手で修正しません。
- ER 図は dbdiagram.io、テーブル定義書は dbdocs.io で、どちらも DBML から作成します。

### ER 図・テーブル定義書

| 成果物 | 作成 | Notion への掲載 |
|:---|:---|:---|
| ER 図 | dbdiagram.io に DBML を取り込み、画像をエクスポート | 画像を貼る |
| テーブル定義書 | dbdocs.io で DBML から生成（`dbdocs build`） | Public リンクを貼る |

DBML を変更した PR のマージ後に、ER 図の画像の貼り替えと、dbdocs.io の再生成を行います。
- DBML から Drizzle ORM のスキーマへの変換は、`@dbml/core` を利用した独自の変換スクリプトで行います（`dbml2drizzle` は MySQL に未対応のため不採用）。
- 生成コマンドは `apps/backend/package.json` に置く予定です。

## :pencil: 記述規約

検討中です（論理名・物理名・説明の管理方法を含む）。

変換スクリプトの検証で確認した制約は次のとおりです。

- テーブル・列のコメント（Note）は、Drizzle ORM のスキーマの JSDoc には出力されますが、データベースには反映されません。
- CHECK 制約、多対多（`<>`）、未対応の型（`uuid` など）は変換できません。変換スクリプトはエラーで停止します。
