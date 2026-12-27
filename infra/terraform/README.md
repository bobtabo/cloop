<p align="center">
<a href="https://developer.hashicorp.com/terraform" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/terraform/terraform-original-wordmark.svg" height="72" alt="Terraform"></a>
&nbsp;&nbsp;
<a href="https://aws.amazon.com/" target="_blank"><img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/amazonwebservices/amazonwebservices-original.svg" height="72" alt="AWS"></a>
&nbsp;&nbsp;
<a href="https://localstack.cloud/" target="_blank"><img src="https://avatars.githubusercontent.com/u/28732122?s=200&v=4" height="72" alt="LocalStack"></a>
</p>

<p align="center">
<a href="https://developer.hashicorp.com/terraform"><img src="https://img.shields.io/badge/Terraform-1.17-844FBA?logo=terraform&logoColor=white" alt="Terraform 1.17"></a>
<a href="https://aws.amazon.com/"><img src="https://img.shields.io/badge/AWS-%E8%A8%AD%E8%A8%88%E3%81%AE%E3%81%BF-FF9900" alt="AWS 設計のみ"></a>
<a href="https://localstack.cloud/"><img src="https://img.shields.io/badge/LocalStack-4.14-4728E3" alt="LocalStack 4.14"></a>
</p>

# Terraform IaC 定義

このディレクトリは、cloop のインフラストラクチャを **Terraform** で IaC 管理するための定義ファイルを環境別に格納しています。<br/>
AWS 環境は理想構成の設計対象であり、実際のデプロイは予定していません。

> [!NOTE]
> 実装するのは LocalStack 向け（`environments/local`）だけです。AWS の各環境は設計のみで、実装しません（[#14](https://github.com/bobtabo/cloop/issues/14)）。

## :file_folder: ディレクトリ構成

```text
terraform/
├── modules/            # 共通モジュール
└── environments/
    ├── local/          # LocalStack 向け（ローカル開発環境）
    ├── develop/        # AWS 開発環境（設計のみ）
    ├── staging/        # AWS ステージング環境（設計のみ）
    └── production/     # AWS 本番環境（設計のみ）
```

## :gear: 環境別ディレクトリ

| ディレクトリ | 用途 | 状態 |
|:---|:---|:---|
| `environments/local/` | LocalStack でのローカル開発・検証 | 実装済み |
| `environments/develop/` | AWS 開発環境の設計 | 設計のみ |
| `environments/staging/` | AWS ステージング環境の設計 | 設計のみ |
| `environments/production/` | AWS 本番環境の設計 | 設計のみ |

## :rocket: ローカル開発（LocalStack）

`environments/local/` は、ローカル開発環境の LocalStack（ホストの 4567）にリソースを作ります。<br/>
通常は [`infra/docker/`](../docker/README.md) の `pnpm local up`・`pnpm local deploy` から実行され、Terraform を直接操作する必要はありません。<br/>
変数（Lambda のビルド結果の場所・DB のパスワード・認可サーバーの URL など）は、スクリプトが `.env` から `TF_VAR_*` で渡します。

### 管理リソース

| ファイル | リソース |
|:---|:---|
| `apigateway.tf` | API Gateway（REST）。すべてのパスを Lambda にプロキシ統合する。ID は `cloop` に固定 |
| `lambda.tf` | API の Lambda・ジョブのワーカーの Lambda（Node.js 24）と IAM ロール、キューからワーカーへの受け渡し。ホットリロードでビルド結果を直接読み込む |
| `storage.tf` | 画像の S3 バケット（パブリックアクセスをすべてブロック）、一時領域（`uploads/`）のライフサイクル、Web アプリからのアップロードの CORS |
| `queue.tf` | ジョブの SQS キュー（可視性タイムアウトはワーカーのタイムアウトの 6 倍）とデッドレターキュー |

### 状態ファイル

状態ファイル（`terraform.tfstate`）はローカルに置き、コミットしません。<br/>
LocalStack は再起動でリソースが消えるため、`pnpm local up`・`start` は状態ファイルを消してから作り直します。

## :white_check_mark: 前提

- Terraform 1.9 以上
- AWS プロバイダーは 6.55 系に固定しています。6.58 以降は REST API の作成後に状態を待つ処理が入り、LocalStack 4.14 では失敗するためです。
