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

---

## :book: 概要

cloop のインフラ構成を **Terraform** で IaC 管理するための定義です。<br/>
AWS 環境は理想構成の設計対象であり、実際のデプロイは予定していません。

```text
terraform/
├── modules/            # 共通モジュール
└── environments/
    ├── local/          # LocalStack 向け（ローカル開発環境）
    ├── develop/        # AWS 開発環境（設計のみ）
    ├── staging/        # AWS ステージング環境（設計のみ）
    └── production/     # AWS 本番環境（設計のみ）
```

> [!NOTE]
> 現在は要件定義・設計段階のため、実装はまだありません。<br/>
> 記載のバージョンは採用予定のもので、実装時に確定します。
