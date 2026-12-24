<p align="center">
<a href="https://www.openapis.org/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/openapi/openapi-original.svg" height="72" alt="OpenAPI"></a>
&nbsp;&nbsp;
<a href="https://swagger.io/tools/swagger-ui/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/swagger/swagger-original.svg" height="72" alt="Swagger"></a>
</p>

<p align="center">
<a href="https://www.openapis.org/"><img src="https://img.shields.io/badge/OpenAPI-3.0.3-6BA539?logo=openapiinitiative&logoColor=white" alt="OpenAPI 3.0.3"></a>
<a href="https://swagger.io/tools/swagger-ui/"><img src="https://img.shields.io/badge/Swagger_UI-5.36.0-85EA2D?logo=swagger&logoColor=black" alt="Swagger UI 5.36.0"></a>
</p>

cloop の **API 仕様（OpenAPI）** です。<br/>
main ブランチに反映されると、GitHub Actions が **GitHub Pages** に公開し、**Swagger UI** で確認できます。

> [!NOTE]
> 現在は要件定義・設計段階のため、実装はまだありません。<br/>
> 記載のバージョンは採用予定のもので、実装時に確定します。

## :file_folder: ディレクトリ構成

```
docs/api-spec/
├── README.md
├── index.html    # Swagger UI（GitHub Pages のトップページ。Swagger UI は CDN から読み込む）
└── openapi.yml   # API 仕様（OpenAPI 3.0.3）。正本（#31）
```

## :globe_with_meridians: 公開

- 公開先：https://bobtabo.github.io/cloop/
- ワークフロー：[`.github/workflows/api-spec.yml`](../../.github/workflows/api-spec.yml)
  - PR・main への push で `openapi.yml` を検証する（OpenAPI Generator の `validate`）。
  - main への push で `docs/api-spec` を GitHub Pages にデプロイする。

## :pencil2: 編集

`openapi.yml` をエディターで直接編集します。ローカルの Swagger UI・Swagger Editor のコンテナは用意しません。<br/>
手元で確認する場合は、次のどちらかを使います。

- エディターの OpenAPI プレビュー（IDE のプラグイン等）
- `npx @redocly/cli lint docs/api-spec/openapi.yml` による検証
