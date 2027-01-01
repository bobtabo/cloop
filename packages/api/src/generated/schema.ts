// このファイルは pnpm --filter @cloop/api generate で生成する。手で修正しない。

export interface paths {
  '/auth/login': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * ユーザー登録・ログイン
     * @description ソーシャルログインの認可コードを受け取り、ユーザーを特定します。いなければ登録します。
     *     認可サーバーが発行した JWT を、ログイン状態として保存して返します。ログイン状態は、ログアウト・退会まで続きます（一定の期間使わなければ切れます）。
     *     スマホアプリには本文で JWT とユーザー ID を返します。Web アプリには HttpOnly のクッキーで返し、本文には含めません。
     *     以降の API には、ユーザー ID と JWT の組を送ります。
     */
    post: operations['login'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/auth/logout': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * ログアウト
     * @description そのログイン状態を削除します。以降、同じ JWT では API を呼べません。Web アプリのときはクッキーも削除します。
     */
    post: operations['logout'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/auth/me': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * ログイン中のユーザー（マイページ上部）
     * @description ログイン中のプロバイダーとアバターの URL・利用状態を返します（利用停止中も使えます）。
     */
    get: operations['getMe'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/auth/me/delete': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * 退会
     * @description 再認証（ソーシャルログインの認可コード等）をボディで受け取り、退会します。
     *     DB のデータ（ログイン状態を含む）を物理削除し、画像・キャッシュの削除は非同期で行います。
     */
    delete: operations['deleteMe'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/settings': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** 利用設定の取得 */
    get: operations['getSettings'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/settings/update': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /** 利用設定の保存 */
    put: operations['updateSettings'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/providers': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** 認証プロバイダーの連携状態 */
    get: operations['listProviders'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/providers/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 認証プロバイダーの追加
     * @description 追加するプロバイダーの認可コード等を受け取り、連携します。追加するプロバイダーでの認証を再認証とみなします。
     *     別のアカウントに紐付いたプロバイダー、同じ種類のプロバイダーの重複は 409 を返します。
     */
    post: operations['createProvider'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/providers/{provider}/delete': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * 認証プロバイダーの解除
     * @description 最後のプロバイダーは解除できず、409 を返します。
     */
    delete: operations['deleteProvider'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/uploads/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 画像のアップロード用の署名付き URL の発行
     * @description 画像の枚数分、S3 の一時領域（`uploads/`）へアップロードする署名付き URL（POST）を発行します。
     *     クライアントは、返された `url` に `fields` とファイルを multipart/form-data で送ります。
     */
    post: operations['createUploads'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/item-analyses/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * アイテム画像解析のジョブの登録
     * @description アップロードした画像のキーを受け取り、解析のジョブを登録します。結果は `GET /jobs/{job_id}` で受け取ります。
     */
    post: operations['createItemAnalysis'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/jobs/{job_id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * ジョブの状態・結果
     * @description 非同期ジョブ（画像解析・提案・再提案）の状態を返します。完了したら `result` に結果、失敗したら `message` に理由を入れます。
     *     ほかのユーザーのジョブ、保持期間の過ぎたジョブは 404 を返します。
     */
    get: operations['getJob'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/items/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * アイテム登録（複数）
     * @description 確認・編集した複数のアイテムを、1 つのトランザクションで登録します。1 件でも検証に失敗したら全件を登録しません。
     *     一時領域の画像が無い場合は 400 を返し、アップロードからやり直してもらいます。
     */
    post: operations['createItems'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/items': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * アイテム一覧・検索
     * @description 論理削除済みのアイテムは含めません。カーソル方式です。
     */
    get: operations['listItems'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/items/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * アイテム詳細・商品情報参照
     * @description 属性・画像（署名付き URL）・商品情報・着用の集計を返します。
     */
    get: operations['getItem'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/items/{id}/update': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * アイテム編集
     * @description 属性と画像を更新します。画像は並び順のとおりに、既存の画像の ID か、新しくアップロードした画像のキーを並べて送ります。先頭が代表画像になります。
     *     送られなかった既存の画像は削除します（着用履歴から参照される画像のファイルは残します）。
     */
    put: operations['updateItem'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/items/{id}/favorite': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * お気に入りの登録・解除
     * @description 登録・解除の値をそのまま送るため、同じ値を何度送っても結果は変わりません。競合しても最後の選択が残るだけのため、楽観排他ロックの `version` は確認も更新もしません
     *     （`version` を上げると、ほかの端末で開いている編集画面の保存が 409 になるため）。
     */
    patch: operations['favoriteItem'];
    trace?: never;
  };
  '/items/{id}/delete': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * アイテム削除
     * @description 論理削除します。着用履歴からは削除後も参照します。
     */
    delete: operations['deleteItem'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/items/{id}/product/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 商品情報検索・商品情報連携
     * @description アイテムの登録済みの情報から商品を検索し、見つかった商品をアイテムに紐付けて基本情報を上書きします（同期）。
     *     取得し直すと、新しい商品で紐付けと基本情報を上書きします。画像・購入価格・購入日は上書きしません。
     *     該当する商品がなければ、アイテムを変更せずに 404（`product_not_found`）を返します。
     */
    post: operations['createItemProduct'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/items/{id}/product/delete': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * 商品情報の連携の解除
     * @description 紐付けた商品情報を削除します。上書きした基本情報は元に戻しません。
     */
    delete: operations['deleteItemProduct'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/weather/forecast': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 天気予報
     * @description 活動地域・日付の予報を返します（ホーム・提案条件の画面）。
     *     日付が今日・明日でないときは 400（`date_out_of_range`）、活動地域が指定も利用設定もないときは 400（`region_not_set`）を返します。
     *     気象情報を取得できないときは 503 を返します。
     */
    get: operations['getWeatherForecast'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/suggestions/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * コーディネート提案のジョブの登録
     * @description 提案条件を受け取り、提案のジョブを登録します。完了すると、ユーザーの提案結果（初回と直前の 1 組）を置き換えます。
     *     活動地域が未設定のときは 400（`region_not_set`）を返します。
     */
    post: operations['createSuggestion'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/suggestion-regenerations/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * コーディネート再提案のジョブの登録
     * @description 再提案のパターンと対象を受け取り、再提案のジョブを登録します。完了すると、直前の提案結果を更新します。
     *     提案結果がない（保持期間が過ぎた等）ときは 404 を返し、クライアントは提案からやり直します。
     */
    post: operations['createSuggestionRegeneration'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/suggestions/revert': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * 元の提案への復帰
     * @description 直前の提案結果を初回の提案結果に戻します。提案結果はユーザーごとに 1 組のため、パスに ID を付けません。
     */
    patch: operations['revertSuggestion'];
    trace?: never;
  };
  '/suggestions/current': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 提案結果の取得
     * @description 初回の提案結果と直前の提案結果を返します。存在しないアイテム・論理削除済み・除外したアイテムを含まないことを検証してから返します。
     */
    get: operations['getCurrentSuggestion'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/wear-records/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 着用履歴登録
     * @description 着用情報（と評価）を登録します。着用日は今日以前に限ります。
     *     気象の観測値は登録時に取得します（同期）。取得できなくても登録し、観測値は null にします。
     */
    post: operations['createWearRecord'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/wear-records': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 着用履歴一覧・検索
     * @description カーソル方式です。
     */
    get: operations['listWearRecords'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/wear-records/calendar': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 着用履歴のカレンダー表示
     * @description 指定した月の着用履歴を、日ごとにまとめて返します。ページングしません。
     */
    get: operations['listWearRecordCalendar'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/wear-records/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /** 着用履歴詳細 */
    get: operations['getWearRecord'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/wear-records/{id}/update': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * 着用履歴編集
     * @description 着用情報を訂正します。着用日・活動地域を変えたときは、気象の観測値を取得し直します。
     */
    put: operations['updateWearRecord'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/wear-records/{id}/evaluation/update': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * 着用時の評価登録
     * @description 体感評価・満足度・メモを登録・編集します。
     */
    put: operations['updateWearRecordEvaluation'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/wear-records/{id}/delete': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * 着用履歴削除
     * @description 物理削除します。
     */
    delete: operations['deleteWearRecord'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/announcements': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 公開中のお知らせの一覧
     * @description いま公開中のお知らせを、公開開始の新しい順に返します（本文は含めません）。
     *     ログインしていなくても使えます。
     *     メンテナンス中も使えます。
     *     ページ番号の方式です。
     */
    get: operations['listAnnouncements'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/announcements/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 公開中のお知らせ
     * @description いま公開中のお知らせの内容を返します（公開予定・公開終了・下書きは `404`）。
     *     ログインしていなくても使えます。
     *     メンテナンス中も使えます。
     */
    get: operations['getAnnouncement'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/policies/{kind}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 公開中の利用規約・プライバシーポリシー
     * @description いま適用中の版の内容を返します（適用開始日より前の版は返しません）。
     *     ログインしていなくても使えます。
     *     メンテナンス中も使えます。
     */
    get: operations['getPolicy'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/auth/login': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 管理サイトのログイン
     * @description 管理サイト専用の Google のクライアントの認可コードを受け取り、ID トークンを確かめます。
     *     初めてのアカウントは、権限 `guest`・利用状態 `pending`（利用申請中）で登録し、利用申請を通知します。
     *     Google が確かめたメールアドレスが無いアカウントは `400`（`invalid_authorization`）、利用状態が `rejected`・`suspended` のアカウントは `403`（`account_not_active`）を返します。
     *     ただし、再申請を許可した `rejected` のアカウントは、利用申請中（権限 `guest`・利用状態 `pending`）に戻し、利用申請を通知します。
     *     ログイン状態はバックエンドが発行するセッションのトークンで持ち、HttpOnly のクッキーで返します（JWT は発行しません。利用者のログイン状態とは別です）。
     */
    post: operations['adminLogin'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/auth/logout': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 管理サイトのログアウト
     * @description ログイン状態を削除し、クッキーを削除します。すべての権限で使えます。
     */
    post: operations['adminLogout'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/auth/me': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * ログイン中のアカウント
     * @description ログイン中のアカウントの名前・アバターの URL・権限・利用状態を返します（アカウントのメニューと、出すメニューの判定に使う）。
     *     すべての権限で使えます。
     *     利用状態が `rejected`・`suspended` になったアカウントは `401` を返し、ログイン状態を削除します。
     */
    get: operations['getAdminMe'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/staffs': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 管理サイトのアカウントの一覧
     * @description 管理サイトのアカウントを、登録の新しい順に返します（利用申請の一覧は `status=pending`）。
     *     権限 `administrator` だけが使えます。
     *     ページ番号の方式です。
     */
    get: operations['listStaffs'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/debug/staffs/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * ダミーのアカウントで利用申請（デバッグ）
     * @description Google の認証結果をダミーにして、ログインと同じ処理で利用申請中（権限 `guest`・利用状態 `pending`）のアカウントを登録し、利用申請を通知します。
     *     Slack の利用承認を、Google アカウントを用意せずに試すためのものです。
     *     設定（`ADMIN_DEBUG=true`）で有効にしたローカル・テストの環境だけで使え、ほかの環境では `404` を返します。
     *     権限 `administrator` だけが使えます。
     */
    post: operations['storeDebugStaff'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/staffs/{id}/approvals/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 利用承認
     * @description 利用申請中（`pending`）のアカウントを承認・拒否し、承認者・承認日時・結果を記録します。
     *     承認すると権限 `operator`・利用状態 `active`、拒否すると利用状態 `rejected` になります。
     *     権限 `administrator` だけが使えます。
     *     利用申請中でないアカウントは `409`（`already_decided`）を返します。
     */
    post: operations['storeStaffApproval'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/slack/interactions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * Slack からの操作
     * @description Slack App のインタラクティブな操作（利用申請の通知の承認・拒否のボタン）を受け取ります。
     *     Slack の署名（`X-Slack-Signature`・`X-Slack-Request-Timestamp`）で Slack からのリクエストであることを確かめ、押した人の Slack のメールアドレスが、利用状態 `active` の `administrator` のアカウントのものかを確かめます。
     *     結果は、通知のメッセージを書き換えて知らせます（権限が無いときは、押した人にだけ見えるメッセージ）。
     *     Slack は 3 秒以内の応答を求めるため、確かめたらすぐに `200` を返します。
     */
    post: operations['handleSlackInteraction'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/users': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 利用者の一覧
     * @description スマホアプリの利用者を、登録の新しい順に返します。
     *     キーワードは、利用者 ID（数字だけのとき）と、連携しているプロバイダーのメールアドレス（部分一致）で探します。
     *     権限 `operator` 以上が使えます。
     *     ページ番号の方式です。
     */
    get: operations['listAdminUsers'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/users/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 利用者の詳細
     * @description 利用者の連携しているプロバイダー・利用設定・利用停止の記録を返します。
     *     クローゼット・着用履歴の内容は返しません。
     *     権限 `operator` 以上が使えます。
     */
    get: operations['getAdminUser'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/users/{id}/suspension/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 利用者の利用停止
     * @description 利用者を利用停止にし、理由を記録します。
     *     今のログイン状態はすぐに破棄します。
     *     利用者はまたログインできますが、利用状態 `suspended` を返し、ログイン・ログアウト・`/auth/me`・退会のほかの API は `403`（`account_suspended`）を返します（理由は利用者には返しません）。
     *     利用停止中でも、退会はできます。
     *     権限 `operator` 以上が使えます。
     *     利用停止中の利用者は `409`（`invalid_status`）を返します。
     */
    post: operations['storeUserSuspension'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/users/{id}/suspension/delete': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * 利用者の停止解除
     * @description 利用停止を解除し、利用者がまたログインできるようにします。
     *     権限 `operator` 以上が使えます。
     *     利用停止中でない利用者は `409`（`invalid_status`）を返します。
     */
    delete: operations['deleteUserSuspension'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/users/{id}/sessions/delete': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * 利用者の強制ログアウト
     * @description 利用者のすべてのログイン状態を破棄します（スマホアプリ・Web とも、次の API で `401` になります）。
     *     利用停止にはしないため、利用者はまたログインできます。
     *     権限 `operator` 以上が使えます。
     */
    delete: operations['deleteUserSessions'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/users/{id}/operations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 利用者への操作の履歴
     * @description 利用者への管理サイトからの操作（利用停止・停止解除・強制ログアウト）を、新しい順に返します。
     *     権限 `operator` 以上が使えます。
     *     ページ番号の方式です。
     */
    get: operations['listUserOperations'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/announcements': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * お知らせの一覧（管理）
     * @description お知らせを、更新の新しい順に返します（下書き・公開予定・公開中・公開終了のすべて）。
     *     権限 `operator` 以上が使えます。
     *     ページ番号の方式です。
     */
    get: operations['listAdminAnnouncements'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/announcements/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * お知らせの登録
     * @description お知らせを登録します（第 1 版）。
     *     `publish` が true なら公開し、false なら下書きにします。
     *     公開開始日時を省略して公開すると、すぐに公開します。
     *     公開終了日時を省略すると、無期限に公開します。
     *     権限 `operator` 以上が使えます。
     */
    post: operations['storeAnnouncement'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/announcements/{id}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * お知らせの詳細（管理）
     * @description お知らせの最新の版の内容を返します。
     *     権限 `operator` 以上が使えます。
     */
    get: operations['getAdminAnnouncement'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/announcements/{id}/update': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * お知らせの更新
     * @description お知らせを更新し、新しい版として改定履歴に残します。
     *     `publish` が false なら下書きに戻し、公開をやめます。
     *     権限 `operator` 以上が使えます。
     */
    put: operations['updateAnnouncement'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/announcements/{id}/revisions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * お知らせの改定履歴
     * @description お知らせの版を、新しい順に返します（本文は含めません）。
     *     権限 `operator` 以上が使えます。
     */
    get: operations['listAnnouncementRevisions'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/policies/{kind}/versions': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 利用規約・プライバシーポリシーの版の一覧
     * @description 版を、新しい順に返します（本文は含めません）。
     *     権限 `operator` 以上が使えます。
     */
    get: operations['listPolicyVersions'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/policies/{kind}/versions/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 利用規約・プライバシーポリシーの下書きの作成
     * @description 新しい版を下書きで作ります（版の番号は、最後の版の次）。
     *     下書きは 1 つだけで、下書きがあるときは `409`（`invalid_status`）を返します。
     *     権限 `operator` 以上が使えます。
     */
    post: operations['storePolicyVersion'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/policies/{kind}/versions/{number}': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 利用規約・プライバシーポリシーの版の詳細
     * @description 版の内容を返します。
     *     権限 `operator` 以上が使えます。
     */
    get: operations['getPolicyVersion'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/policies/{kind}/versions/{number}/update': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * 利用規約・プライバシーポリシーの下書きの更新
     * @description 下書きの版の内容を更新します。
     *     公開した版は変えられず、`409`（`invalid_status`）を返します。
     *     権限 `operator` 以上が使えます。
     */
    put: operations['updatePolicyVersion'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/policies/{kind}/versions/{number}/publication/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 利用規約・プライバシーポリシーの公開
     * @description 下書きの版を、適用開始日を決めて公開します。
     *     適用開始日（日本時間）になると、その版が公開中になり、前の版は過去の版になります。
     *     適用開始日より前に、新しい版を見せることはしません。
     *     権限 `administrator` だけが使えます。
     *     下書きでない版は `409`（`invalid_status`）を返します。
     */
    post: operations['storePolicyPublication'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/uploads/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * コンテンツの本文の画像のアップロード用の署名付き URL の発行
     * @description 画像の枚数分、S3 の一時領域へアップロードする署名付き URL（POST）を発行します。
     *     クライアントは、返された `url` に `fields` とファイルを multipart/form-data で送り、本文の画像に `key` を入れて保存します。
     *     保存すると、画像を公開の場所に移し、本文の画像を公開の URL にします。
     *     権限 `operator` 以上が使えます。
     */
    post: operations['createAdminUploads'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/staffs/{id}/update': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    /**
     * 管理サイトのアカウントの権限の変更
     * @description 利用中（`active`）のアカウントの権限を変え、操作の履歴に記録します。
     *     権限 `administrator` だけが使えます。
     *     自分自身は `409`（`self_operation`）、最後の利用中の `administrator` の権限を下げるときは `409`（`last_administrator`）、利用中でないアカウントは `409`（`invalid_status`）を返します。
     */
    put: operations['updateStaff'];
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/staffs/{id}/suspension/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 管理サイトのアカウントの利用停止
     * @description 利用中（`active`）のアカウントを利用停止（`suspended`）にし、今のログイン状態をすぐに破棄します。
     *     権限は変えません（停止を解除すると、停止する前の権限で使えます）。
     *     操作の履歴に記録します。
     *     権限 `administrator` だけが使えます。
     *     自分自身は `409`（`self_operation`）、最後の利用中の `administrator` は `409`（`last_administrator`）、利用中でないアカウントは `409`（`invalid_status`）を返します。
     */
    post: operations['storeStaffSuspension'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/staffs/{id}/suspension/delete': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    /**
     * 管理サイトのアカウントの停止解除
     * @description 利用停止（`suspended`）を解除し、利用中（`active`）に戻します（権限は停止する前のまま）。
     *     操作の履歴に記録します。
     *     権限 `administrator` だけが使えます。
     *     利用停止でないアカウントは `409`（`invalid_status`）を返します。
     */
    delete: operations['deleteStaffSuspension'];
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/staffs/{id}/reapplication/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * 管理サイトのアカウントの再申請の許可
     * @description 拒否（`rejected`）したアカウントが、もう一度利用申請できるようにします。
     *     利用状態は変えず、本人が次にログインしたときに利用申請中（権限 `guest`・利用状態 `pending`）になり、利用申請を通知します。
     *     操作の履歴に記録します。
     *     権限 `administrator` だけが使えます。
     *     拒否でないアカウント・もう許可したアカウントは `409`（`invalid_status`）を返します。
     */
    post: operations['storeStaffReapplication'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/staff-operations': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * 管理サイトのアカウントへの操作の履歴（承認履歴）
     * @description アカウントへの操作（承認・拒否・権限の変更・利用停止・停止解除・再申請の許可）を、新しい順に返します。
     *     権限 `administrator` だけが使えます。
     *     ページ番号の方式です。
     */
    get: operations['listStaffOperations'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/maintenances': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    /**
     * メンテナンスの一覧（予約と履歴）
     * @description メンテナンスを、開始の新しい順に返します。
     *     `running` には、いまメンテナンス中のもの（無ければ null）を返します。
     *     権限 `administrator` だけが使えます。
     *     ページ番号の方式です。
     */
    get: operations['listMaintenances'];
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/maintenances/store': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    /**
     * メンテナンスの開始・予約
     * @description 開始日時を省略すると、すぐにメンテナンスを開始します。
     *     開始日時を入れると、その日時からのメンテナンスを予約します。
     *     終了日時を省略すると、解除するまで続けます。
     *     メンテナンス中は、利用者の API が `503`（`under_maintenance`）を返します（管理サイト・公開中のコンテンツの API は止めません）。
     *     権限 `administrator` だけが使えます。
     *     期間がほかのメンテナンスと重なるときは `409`（`maintenance_overlap`）を返します。
     */
    post: operations['storeMaintenance'];
    delete?: never;
    options?: never;
    head?: never;
    patch?: never;
    trace?: never;
  };
  '/admin/maintenances/{id}/finish': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * メンテナンスの解除
     * @description メンテナンス中のメンテナンスを、すぐに終わらせます。
     *     権限 `administrator` だけが使えます。
     *     メンテナンス中でないものは `409`（`invalid_status`）を返します。
     */
    patch: operations['finishMaintenance'];
    trace?: never;
  };
  '/admin/maintenances/{id}/cancel': {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    get?: never;
    put?: never;
    post?: never;
    delete?: never;
    options?: never;
    head?: never;
    /**
     * メンテナンスの予約の取り消し
     * @description 開始前の予約を取り消します（履歴には残します）。
     *     権限 `administrator` だけが使えます。
     *     開始前でないものは `409`（`invalid_status`）を返します。
     */
    patch: operations['cancelMaintenance'];
    trace?: never;
  };
}
export type webhooks = Record<string, never>;
export interface components {
  schemas: {
    /** @description エラーレスポンス。クライアントは知らない値を受け取ったら、HTTP のステータスごとの汎用のメッセージを表示する */
    Error: {
      /**
       * @description エラーの値
       *     - validation_error: 形式の検証のエラー（`errors` 付き）
       *     - bad_request: JSON として読めない等、項目に紐付かない形式の誤り
       *     - date_out_of_range: 提案の対象日が今日・明日でない、着用日・購入日が今日より後
       *     - region_not_set: 活動地域が指定も利用設定もない
       *     - invalid_item: 本文で指定したアイテムが、存在しない・ほかのユーザーの・論理削除済み
       *     - conflicting_items: 着用したいアイテムと避けたいアイテムの重複
       *     - invalid_regeneration_target: 再提案の対象の案・アイテムが、直前の提案結果にない
       *     - image_not_found: 一時領域の画像がない（期限切れ・ほかのユーザーのキー）
       *     - invalid_authorization: ソーシャルログインの認可コード・PKCE・nonce の検証の失敗
       *     - account_not_active: 管理サイトのアカウントの利用状態が、拒否・停止
       *     - account_suspended: 利用者が利用停止中
       *     - unauthenticated: ユーザー ID・JWT がない・その組のログイン状態がない（ログアウト・退会・期限切れ）
       *     - forbidden: CSRF 対策の不合格
       *     - insufficient_role: 管理サイトのアカウントの権限が足りない
       *     - not_found: リソースがない
       *     - product_not_found: 該当する商品がない
       *     - version_conflict: 楽観排他ロックの競合
       *     - last_provider: 最後のプロバイダーの解除
       *     - provider_linked_to_another_user: 別のアカウントに紐付いたプロバイダーの追加
       *     - provider_already_linked: 同じ種類のプロバイダーの重複
       *     - duplicated_request: 同じ冪等キーのリクエストが処理中
       *     - already_decided: 利用申請中でないアカウントの承認・拒否
       *     - invalid_status: 今の状態ではできない操作（停止中でない利用停止の解除、下書きでない版の更新など）
       *     - self_operation: 管理サイトのアカウントが、自分自身の権限の変更・利用停止をしようとした
       *     - last_administrator: 最後の利用中の Administrator の権限を下げる・利用停止する
       *     - maintenance_overlap: メンテナンスの期間が、ほかのメンテナンスと重なる
       *     - too_many_requests: 回数制限の超過
       *     - internal_server_error: 想定外のエラー
       *     - service_unavailable: 外部サービスに接続できない
       *     - under_maintenance: メンテナンス中
       * @example not_found
       * @enum {string}
       */
      message:
        | 'validation_error'
        | 'bad_request'
        | 'date_out_of_range'
        | 'region_not_set'
        | 'invalid_item'
        | 'conflicting_items'
        | 'invalid_regeneration_target'
        | 'image_not_found'
        | 'invalid_authorization'
        | 'account_not_active'
        | 'account_suspended'
        | 'unauthenticated'
        | 'forbidden'
        | 'insufficient_role'
        | 'not_found'
        | 'product_not_found'
        | 'version_conflict'
        | 'last_provider'
        | 'provider_linked_to_another_user'
        | 'provider_already_linked'
        | 'duplicated_request'
        | 'already_decided'
        | 'invalid_status'
        | 'self_operation'
        | 'last_administrator'
        | 'maintenance_overlap'
        | 'too_many_requests'
        | 'internal_server_error'
        | 'service_unavailable'
        | 'under_maintenance';
      /** @description 形式の検証のエラーのときだけ、項目ごとの違反 */
      errors?: components['schemas']['FieldError'][];
    };
    FieldError: {
      /**
       * @description 項目の位置（本文は配列の添字を含む。クエリ・パスはパラメーター名）
       * @example items[0].name
       */
      field: string;
      /**
       * @description 違反の種類
       * @example too_long
       * @enum {string}
       */
      code: 'required' | 'too_long' | 'too_short' | 'out_of_range' | 'invalid_format' | 'invalid_value' | 'duplicated';
    };
    /** @description 更新・削除・個別の操作の成功 */
    Message: {
      /** @example SUCCESS */
      message: string;
    };
    VersionOnly: {
      /**
       * Format: int64
       * @description 楽観排他ロック用バージョン番号
       */
      version: number;
    };
    /** @description 次ページ取得用のカーソル。次ページがなければ null */
    NextCursor: string | null;
    /**
     * @description 認証プロバイダー
     * @enum {string}
     */
    Provider: 'google' | 'line' | 'amazon';
    /** @description ソーシャルログインの認可の結果。ログイン・プロバイダーの追加・退会の再認証で使う */
    SocialAuthorization: {
      provider: components['schemas']['Provider'];
      /**
       * @description クライアントの種類（その環境の cloop のクライアント ID を選ぶため）
       * @enum {string}
       */
      platform: 'web' | 'ios' | 'android';
      /** @description 認可コード */
      code: string;
      /** @description PKCE の値 */
      code_verifier: string;
      /** @description 認可画面に渡したリダイレクト URI */
      redirect_uri: string;
      /** @description ID トークンの検証に使う値（OIDC のプロバイダーのときは必須） */
      nonce?: string;
    };
    /** @description 管理サイトの Google のログインの認可の結果 */
    AdminAuthorization: {
      /** @description 認可コード */
      code: string;
      /** @description PKCE の値 */
      code_verifier: string;
      /** @description 認可画面に渡したリダイレクト URI */
      redirect_uri: string;
      /** @description ID トークンの検証に使う値 */
      nonce: string;
    };
    /**
     * @description 管理サイトのアカウントの権限
     * @enum {string}
     */
    StaffRole: 'guest' | 'operator' | 'administrator';
    /**
     * @description 管理サイトのアカウントの利用状態（pending は利用申請中）
     * @enum {string}
     */
    StaffStatus: 'pending' | 'active' | 'rejected' | 'suspended';
    /**
     * @description 利用承認の結果
     * @enum {string}
     */
    ApprovalResult: 'approved' | 'rejected';
    /** @description ログイン中の管理サイトのアカウント */
    StaffMe: {
      /** @description 名前（Google のプロフィールの名前。無ければメールアドレス） */
      name: string;
      /** @description Google のプロフィールのアバター URL（取得できないときは null） */
      avatar_url: string | null;
      role: components['schemas']['StaffRole'];
      status: components['schemas']['StaffStatus'];
    };
    /** @description 管理サイトのアカウント */
    Staff: {
      /**
       * Format: int64
       * @description アカウント ID
       */
      id: number;
      /** @description Google が確かめたメールアドレス */
      email: string;
      /** @description Google のプロフィールの名前 */
      name: string | null;
      /** @description Google のプロフィールのアバター URL */
      avatar_url: string | null;
      role: components['schemas']['StaffRole'];
      status: components['schemas']['StaffStatus'];
      /**
       * Format: date-time
       * @description 登録日時（利用申請の日時）
       */
      created_at: string;
      /**
       * Format: date-time
       * @description 最終ログイン日時
       */
      last_login_at: string | null;
      /** @description 拒否したアカウントに、再申請を許可したか（次のログインで利用申請中になる） */
      reapply_allowed: boolean;
    };
    /** @description ページ番号の方式のページの情報 */
    Pager: {
      /** @description いまのページ番号 */
      current_page: number;
      /** @description 最後のページ番号（0 件のときは 1） */
      last_page: number;
      /** @description 1 ページあたりの件数 */
      per_page: number;
      /** @description 全件数 */
      total: number;
    };
    LoginResult: {
      /** @description 認可サーバーが発行した JWT（スマホアプリのときだけ返す。Web アプリはクッキー） */
      access_token?: string;
      /**
       * Format: int64
       * @description ユーザー ID（スマホアプリのときだけ返す。JWT と組で送る）
       */
      user_id?: number;
      /** @description 初回登録のときは true（利用設定への案内に使う） */
      is_new_user: boolean;
      status: components['schemas']['UserStatus'];
    };
    /** @description ログイン中のユーザー（マイページ上部） */
    AuthMe: {
      status: components['schemas']['UserStatus'];
      login_provider: components['schemas']['Provider'];
      /** @description ログイン中のプロバイダーのアバター URL（Amazon・取得できないときは null） */
      avatar_url: string | null;
    };
    ProviderLink: {
      provider: components['schemas']['Provider'];
      /** @description 連携しているか */
      linked: boolean;
      /** @description 現在ログイン中のプロバイダーか */
      is_current: boolean;
      /**
       * Format: date-time
       * @description 連携日時
       */
      linked_at?: string | null;
    };
    /** @description 利用設定 */
    Settings: {
      /**
       * @description 活動地域（未設定は null）
       * @enum {string|null}
       */
      region:
        | 'hokkaido'
        | 'aomori'
        | 'iwate'
        | 'miyagi'
        | 'akita'
        | 'yamagata'
        | 'fukushima'
        | 'ibaraki'
        | 'tochigi'
        | 'gunma'
        | 'saitama'
        | 'chiba'
        | 'tokyo'
        | 'kanagawa'
        | 'niigata'
        | 'toyama'
        | 'ishikawa'
        | 'fukui'
        | 'yamanashi'
        | 'nagano'
        | 'gifu'
        | 'shizuoka'
        | 'aichi'
        | 'mie'
        | 'shiga'
        | 'kyoto'
        | 'osaka'
        | 'hyogo'
        | 'nara'
        | 'wakayama'
        | 'tottori'
        | 'shimane'
        | 'okayama'
        | 'hiroshima'
        | 'yamaguchi'
        | 'tokushima'
        | 'kagawa'
        | 'ehime'
        | 'kochi'
        | 'fukuoka'
        | 'saga'
        | 'nagasaki'
        | 'kumamoto'
        | 'oita'
        | 'miyazaki'
        | 'kagoshima'
        | 'okinawa'
        | null;
      /**
       * @description 体感の傾向
       * @enum {string}
       */
      temperature_tendency: 'heat_sensitive' | 'normal' | 'cold_sensitive';
      /**
       * @description ライフスタイル
       * @enum {string|null}
       */
      lifestyle: 'desk_work' | 'active' | 'home' | null;
      /**
       * Format: int64
       * @description 楽観排他ロック用バージョン番号
       */
      version: number;
    };
    SettingsUpdate: {
      /**
       * @description 活動地域
       * @enum {string}
       */
      region:
        | 'hokkaido'
        | 'aomori'
        | 'iwate'
        | 'miyagi'
        | 'akita'
        | 'yamagata'
        | 'fukushima'
        | 'ibaraki'
        | 'tochigi'
        | 'gunma'
        | 'saitama'
        | 'chiba'
        | 'tokyo'
        | 'kanagawa'
        | 'niigata'
        | 'toyama'
        | 'ishikawa'
        | 'fukui'
        | 'yamanashi'
        | 'nagano'
        | 'gifu'
        | 'shizuoka'
        | 'aichi'
        | 'mie'
        | 'shiga'
        | 'kyoto'
        | 'osaka'
        | 'hyogo'
        | 'nara'
        | 'wakayama'
        | 'tottori'
        | 'shimane'
        | 'okayama'
        | 'hiroshima'
        | 'yamaguchi'
        | 'tokushima'
        | 'kagawa'
        | 'ehime'
        | 'kochi'
        | 'fukuoka'
        | 'saga'
        | 'nagasaki'
        | 'kumamoto'
        | 'oita'
        | 'miyazaki'
        | 'kagoshima'
        | 'okinawa';
      /**
       * @description 体感の傾向
       * @enum {string}
       */
      temperature_tendency: 'heat_sensitive' | 'normal' | 'cold_sensitive';
      /**
       * @description ライフスタイル
       * @enum {string|null}
       */
      lifestyle: 'desk_work' | 'active' | 'home' | null;
      /** Format: int64 */
      version: number;
    };
    /** @description S3 の署名付き URL（POST） */
    Upload: {
      /**
       * @description アップロード先の画像のキー（解析・登録の API に渡す）
       * @example uploads/1/0f8e3c2a.jpg
       */
      image_key: string;
      /** @description アップロード先の URL */
      url: string;
      /** @description フォームに含める項目（署名・ポリシーなど） */
      fields: {
        [key: string]: string;
      };
      /**
       * Format: date-time
       * @description 署名付き URL の有効期限
       */
      expires_at: string;
    };
    JobAccepted: {
      /** @description ジョブ ID */
      job_id: string;
      status: components['schemas']['JobStatus'];
    };
    /**
     * @description ジョブの状態（queued=受付、processing=処理中、completed=完了、failed=失敗）
     * @enum {string}
     */
    JobStatus: 'queued' | 'processing' | 'completed' | 'failed';
    Job: {
      job_id: string;
      /**
       * @description ジョブの種類（item_analysis=画像解析、suggestion=提案、suggestion_regeneration=再提案）
       * @enum {string}
       */
      type: 'item_analysis' | 'suggestion' | 'suggestion_regeneration';
      status: components['schemas']['JobStatus'];
      /** @description 完了したときの結果（完了するまでは含めない）。画像解析は ItemAnalysisResult、提案・再提案は SuggestionSet */
      result?: components['schemas']['ItemAnalysisResult'] | components['schemas']['SuggestionSet'];
      /** @description 失敗したときの理由 */
      message?: string | null;
    };
    /** @description 画像解析の結果（確定前のため DB には保存しない） */
    ItemAnalysisResult: {
      /** @description 検出したアイテム */
      detected_items: (components['schemas']['ItemAttributes'] & {
        /** @description アイテムの画像のキー（切り出した画像を含む）。先頭が代表画像 */
        image_keys: string[];
        /** @description 確認画面で表示するための署名付き URL（image_keys と同じ順） */
        image_urls?: string[];
      })[];
    };
    /** @description アイテムの属性 */
    ItemAttributes: {
      /**
       * @description アイテム名
       * @example ブルーのニット
       */
      name: string;
      /**
       * @description カテゴリー
       * @enum {string}
       */
      category: 'tops' | 'bottoms' | 'outer' | 'shoes' | 'accessories';
      /**
       * @description カラー
       * @enum {string|null}
       */
      color?:
        | 'white'
        | 'black'
        | 'gray'
        | 'beige'
        | 'brown'
        | 'navy'
        | 'blue'
        | 'green'
        | 'yellow'
        | 'orange'
        | 'red'
        | 'pink'
        | 'purple'
        | 'multi'
        | null;
      /** @description 柄 */
      pattern?: string | null;
      /** @description 素材 */
      material?: string | null;
      /**
       * @description 生地の厚さ
       * @enum {string|null}
       */
      thickness?: 'thin' | 'regular' | 'thick' | null;
      /** @description サイズ */
      size?: string | null;
      /** @description ブランド */
      brand?: string | null;
      /** @description 購入価格（円） */
      purchase_price?: number | null;
      /**
       * Format: date
       * @description 購入日（今日以前）
       */
      purchase_date?: string | null;
      /** @description 購入ショップ */
      purchase_shop?: string | null;
      /** @description メモ（改行可） */
      memo?: string | null;
    };
    ItemCreate: components['schemas']['ItemAttributes'] & {
      /** @description 画像のキー（一時領域。1〜10 枚。並び順のとおり。先頭が代表画像） */
      image_keys: string[];
    };
    ItemUpdate: components['schemas']['ItemAttributes'] & {
      /** @description 画像（1〜10 枚。並び順のとおり。先頭が代表画像）。既存の画像は image_id、新しい画像は image_key を指定する */
      images: (
        | {
            /**
             * Format: int64
             * @description 既存の画像の ID
             */
            image_id: number;
          }
        | {
            /** @description 新しくアップロードした画像のキー */
            image_key: string;
          }
      )[];
      /** Format: int64 */
      version: number;
    };
    ItemImage: {
      /**
       * Format: int64
       * @description 画像 ID
       */
      id: number;
      /** @description 有効期限の短い署名付き URL */
      url: string;
    };
    /** @description 一覧の 1 件 */
    ItemSummary: {
      /** Format: int64 */
      id: number;
      name: string;
      /** @enum {string} */
      category: 'tops' | 'bottoms' | 'outer' | 'shoes' | 'accessories';
      /** @enum {string|null} */
      color?:
        | 'white'
        | 'black'
        | 'gray'
        | 'beige'
        | 'brown'
        | 'navy'
        | 'blue'
        | 'green'
        | 'yellow'
        | 'orange'
        | 'red'
        | 'pink'
        | 'purple'
        | 'multi'
        | null;
      brand?: string | null;
      is_favorite: boolean;
      /** @description 代表画像の署名付き URL */
      image_url: string | null;
    };
    /** @description 外部サービスから取得した商品情報。アイテムの `product` で使い、連携していなければ null */
    ItemProduct: {
      /**
       * @description 外部サービス（rakuten=楽天市場、yahoo=Yahoo!ショッピング）
       * @enum {string}
       */
      service: 'rakuten' | 'yahoo';
      product_name: string;
      /** @description 販売価格（円。取得時点） */
      price?: number | null;
      shop_name?: string | null;
      /** @description 商品ページの URL */
      url: string;
      /** Format: date-time */
      fetched_at: string;
    } | null;
    Item: {
      /** Format: int64 */
      id: number;
    } & components['schemas']['ItemAttributes'] & {
        is_favorite: boolean;
        /** @description 画像（並び順。先頭が代表画像） */
        images: components['schemas']['ItemImage'][];
        product: components['schemas']['ItemProduct'];
        /**
         * Format: date
         * @description 最終着用日（着用履歴から集計）
         */
        last_worn_on: string | null;
        /** @description 着用回数（着用履歴から集計） */
        wear_count: number;
        /** Format: int64 */
        version: number;
        /** Format: date-time */
        created_at: string;
        /** Format: date-time */
        updated_at: string;
      };
    /** @description 天気予報 */
    WeatherForecast: {
      /** @enum {string} */
      region:
        | 'hokkaido'
        | 'aomori'
        | 'iwate'
        | 'miyagi'
        | 'akita'
        | 'yamagata'
        | 'fukushima'
        | 'ibaraki'
        | 'tochigi'
        | 'gunma'
        | 'saitama'
        | 'chiba'
        | 'tokyo'
        | 'kanagawa'
        | 'niigata'
        | 'toyama'
        | 'ishikawa'
        | 'fukui'
        | 'yamanashi'
        | 'nagano'
        | 'gifu'
        | 'shizuoka'
        | 'aichi'
        | 'mie'
        | 'shiga'
        | 'kyoto'
        | 'osaka'
        | 'hyogo'
        | 'nara'
        | 'wakayama'
        | 'tottori'
        | 'shimane'
        | 'okayama'
        | 'hiroshima'
        | 'yamaguchi'
        | 'tokushima'
        | 'kagawa'
        | 'ehime'
        | 'kochi'
        | 'fukuoka'
        | 'saga'
        | 'nagasaki'
        | 'kumamoto'
        | 'oita'
        | 'miyazaki'
        | 'kagoshima'
        | 'okinawa';
      /** Format: date */
      date: string;
      /**
       * @description 天候
       * @enum {string|null}
       */
      weather_condition?: 'sunny' | 'cloudy' | 'rainy' | 'snowy' | null;
      high_celsius?: number | null;
      low_celsius?: number | null;
      /** @description 降水確率（%） */
      precipitation_probability?: number | null;
      humidity_percent?: number | null;
      wind_speed_mps?: number | null;
    };
    /** @description 提案条件 */
    SuggestionCondition: {
      /**
       * Format: date
       * @description 着用予定日（今日・明日）
       */
      target_date: string;
      /**
       * @description 活動地域（省略時は利用設定の活動地域）
       * @enum {string|null}
       */
      region?:
        | 'hokkaido'
        | 'aomori'
        | 'iwate'
        | 'miyagi'
        | 'akita'
        | 'yamagata'
        | 'fukushima'
        | 'ibaraki'
        | 'tochigi'
        | 'gunma'
        | 'saitama'
        | 'chiba'
        | 'tokyo'
        | 'kanagawa'
        | 'niigata'
        | 'toyama'
        | 'ishikawa'
        | 'fukui'
        | 'yamanashi'
        | 'nagano'
        | 'gifu'
        | 'shizuoka'
        | 'aichi'
        | 'mie'
        | 'shiga'
        | 'kyoto'
        | 'osaka'
        | 'hyogo'
        | 'nara'
        | 'wakayama'
        | 'tottori'
        | 'shimane'
        | 'okayama'
        | 'hiroshima'
        | 'yamaguchi'
        | 'tokushima'
        | 'kagawa'
        | 'ehime'
        | 'kochi'
        | 'fukuoka'
        | 'saga'
        | 'nagasaki'
        | 'kumamoto'
        | 'oita'
        | 'miyazaki'
        | 'kagoshima'
        | 'okinawa'
        | null;
      /**
       * @description 着用シーン
       * @enum {string|null}
       */
      scene?: 'work' | 'holiday' | 'outing' | null;
      /** @description 着用したいアイテム（避けたいアイテムと重複不可） */
      wanted_item_ids?: number[];
      /** @description 避けたいアイテム（着用したいアイテムと重複不可） */
      avoided_item_ids?: number[];
    };
    /** @description 再提案の指定。`pattern` によって必須の項目が変わる */
    SuggestionRegeneration:
      | components['schemas']['SuggestionRegenerationAll']
      | components['schemas']['SuggestionRegenerationItems']
      | components['schemas']['SuggestionRegenerationCategory'];
    /** @description 全体の再提案 */
    SuggestionRegenerationAll: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      pattern: 'all';
    };
    /** @description 指定したアイテムの変更（change_items）・維持（keep_items）による再提案 */
    SuggestionRegenerationItems: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      pattern: 'change_items' | 'keep_items';
      /** @description 対象の全身コーディネート（0 始まり） */
      outfit_index: number;
      /** @description 変更・維持するアイテム */
      item_ids: number[];
    };
    /** @description カテゴリーの候補の出し直し */
    SuggestionRegenerationCategory: {
      /**
       * @description discriminator enum property added by openapi-typescript
       * @enum {string}
       */
      pattern: 'category';
      /**
       * @description 候補を出し直すカテゴリー
       * @enum {string}
       */
      category: 'tops' | 'bottoms' | 'outer' | 'shoes' | 'accessories';
    };
    SuggestedItem: {
      /** Format: int64 */
      id: number;
      name: string;
      /** @enum {string} */
      category: 'tops' | 'bottoms' | 'outer' | 'shoes' | 'accessories';
      /** @description 代表画像の署名付き URL */
      image_url?: string | null;
    };
    /** @description 1 回の提案結果（全身コーディネートの複数案とカテゴリー別候補） */
    Suggestion: {
      /** @description 全身コーディネートの案 */
      outfits: {
        items: components['schemas']['SuggestedItem'][];
        /** @description 提案理由 */
        reason: string;
      }[];
      /** @description カテゴリー別のアイテム候補 */
      candidates: {
        /** @enum {string} */
        category: 'tops' | 'bottoms' | 'outer' | 'shoes' | 'accessories';
        items: components['schemas']['SuggestedItem'][];
      }[];
    };
    /** @description ユーザーの提案結果（初回と直前の 1 組）。`weather` は提案に使った天気予報 */
    SuggestionSet: {
      condition: components['schemas']['SuggestionCondition'];
      weather: components['schemas']['WeatherForecast'];
      initial: components['schemas']['Suggestion'];
      latest: components['schemas']['Suggestion'];
    };
    /** @description 着用時の評価 */
    WearEvaluation: {
      /**
       * @description 暑さ／寒さに対する評価（5 段階）
       * @enum {string|null}
       */
      feeling?: 'hot' | 'slightly_hot' | 'comfortable' | 'slightly_cold' | 'cold' | null;
      /** @description 服装に対する満足度（星 5 段階） */
      satisfaction?: number | null;
      /** @description メモ（改行可） */
      memo?: string | null;
    };
    WearRecordInput: {
      /**
       * Format: date
       * @description 着用日（今日以前）
       */
      worn_on: string;
      /**
       * @description 活動地域
       * @enum {string}
       */
      region:
        | 'hokkaido'
        | 'aomori'
        | 'iwate'
        | 'miyagi'
        | 'akita'
        | 'yamagata'
        | 'fukushima'
        | 'ibaraki'
        | 'tochigi'
        | 'gunma'
        | 'saitama'
        | 'chiba'
        | 'tokyo'
        | 'kanagawa'
        | 'niigata'
        | 'toyama'
        | 'ishikawa'
        | 'fukui'
        | 'yamanashi'
        | 'nagano'
        | 'gifu'
        | 'shizuoka'
        | 'aichi'
        | 'mie'
        | 'shiga'
        | 'kyoto'
        | 'osaka'
        | 'hyogo'
        | 'nara'
        | 'wakayama'
        | 'tottori'
        | 'shimane'
        | 'okayama'
        | 'hiroshima'
        | 'yamaguchi'
        | 'tokushima'
        | 'kagawa'
        | 'ehime'
        | 'kochi'
        | 'fukuoka'
        | 'saga'
        | 'nagasaki'
        | 'kumamoto'
        | 'oita'
        | 'miyazaki'
        | 'kagoshima'
        | 'okinawa';
      /**
       * @description 着用シーン
       * @enum {string|null}
       */
      scene?: 'work' | 'holiday' | 'outing' | null;
      /** @description 着用したアイテム（提案からの登録では、提案結果のアイテムの ID をクライアントが渡す） */
      item_ids: number[];
    };
    WearRecordCreate: components['schemas']['WearRecordInput'] & components['schemas']['WearEvaluation'];
    WearRecordUpdate: components['schemas']['WearRecordInput'] & components['schemas']['VersionOnly'];
    /** @description 着用したアイテム（登録時点のアイテム名・カテゴリー・代表画像） */
    WornItem: {
      /** Format: int64 */
      item_id: number;
      item_name: string;
      /** @enum {string} */
      item_category: 'tops' | 'bottoms' | 'outer' | 'shoes' | 'accessories';
      /** @description 登録時点の代表画像の署名付き URL */
      image_url?: string | null;
      /** @description アイテムが論理削除済みか */
      is_deleted: boolean;
    };
    /** @description 気象の観測値（取得できなかった項目は null） */
    WeatherObservation: {
      /**
       * @description 天候
       * @enum {string|null}
       */
      weather_condition?: 'sunny' | 'cloudy' | 'rainy' | 'snowy' | null;
      high_celsius?: number | null;
      low_celsius?: number | null;
      precipitation_mm?: number | null;
      humidity_percent?: number | null;
      wind_speed_mps?: number | null;
      /**
       * Format: date-time
       * @description 気象情報の取得日時
       */
      observed_at?: string | null;
    };
    WearRecord: {
      /** Format: int64 */
      id: number;
      /** Format: date */
      worn_on: string;
      /** @enum {string} */
      region:
        | 'hokkaido'
        | 'aomori'
        | 'iwate'
        | 'miyagi'
        | 'akita'
        | 'yamagata'
        | 'fukushima'
        | 'ibaraki'
        | 'tochigi'
        | 'gunma'
        | 'saitama'
        | 'chiba'
        | 'tokyo'
        | 'kanagawa'
        | 'niigata'
        | 'toyama'
        | 'ishikawa'
        | 'fukui'
        | 'yamanashi'
        | 'nagano'
        | 'gifu'
        | 'shizuoka'
        | 'aichi'
        | 'mie'
        | 'shiga'
        | 'kyoto'
        | 'osaka'
        | 'hyogo'
        | 'nara'
        | 'wakayama'
        | 'tottori'
        | 'shimane'
        | 'okayama'
        | 'hiroshima'
        | 'yamaguchi'
        | 'tokushima'
        | 'kagawa'
        | 'ehime'
        | 'kochi'
        | 'fukuoka'
        | 'saga'
        | 'nagasaki'
        | 'kumamoto'
        | 'oita'
        | 'miyazaki'
        | 'kagoshima'
        | 'okinawa';
      /** @enum {string|null} */
      scene: 'work' | 'holiday' | 'outing' | null;
      items: components['schemas']['WornItem'][];
      weather: components['schemas']['WeatherObservation'];
      /** Format: int64 */
      version: number;
      /** Format: date-time */
      created_at: string;
      /** Format: date-time */
      updated_at: string;
    } & components['schemas']['WearEvaluation'];
    /** @description カレンダーの 1 日分（着用履歴のある日だけ返す） */
    WearCalendarDay: {
      /** Format: date */
      date: string;
      records: {
        /** Format: int64 */
        id: number;
        items: components['schemas']['WornItem'][];
      }[];
    };
    /**
     * @description 利用者の利用状態
     * @enum {string}
     */
    UserStatus: 'active' | 'suspended';
    /**
     * @description 利用者への操作（利用停止・停止解除・強制ログアウト）
     * @enum {string}
     */
    UserOperationType: 'suspended' | 'unsuspended' | 'sessions_deleted';
    /** @description 利用者が連携しているプロバイダー */
    AdminUserProvider: {
      provider: components['schemas']['Provider'];
      /** @description プロバイダーから取得したメールアドレス */
      email: string | null;
      /**
       * Format: date-time
       * @description このプロバイダーでの最終ログイン日時
       */
      last_login_at: string | null;
    };
    /** @description 管理サイトで見る利用者 */
    AdminUser: {
      /**
       * Format: int64
       * @description 利用者 ID
       */
      id: number;
      /** @description 連携しているプロバイダー */
      providers: components['schemas']['AdminUserProvider'][];
      /**
       * @description 活動地域（未設定は null）
       * @enum {string|null}
       */
      region:
        | 'hokkaido'
        | 'aomori'
        | 'iwate'
        | 'miyagi'
        | 'akita'
        | 'yamagata'
        | 'fukushima'
        | 'ibaraki'
        | 'tochigi'
        | 'gunma'
        | 'saitama'
        | 'chiba'
        | 'tokyo'
        | 'kanagawa'
        | 'niigata'
        | 'toyama'
        | 'ishikawa'
        | 'fukui'
        | 'yamanashi'
        | 'nagano'
        | 'gifu'
        | 'shizuoka'
        | 'aichi'
        | 'mie'
        | 'shiga'
        | 'kyoto'
        | 'osaka'
        | 'hyogo'
        | 'nara'
        | 'wakayama'
        | 'tottori'
        | 'shimane'
        | 'okayama'
        | 'hiroshima'
        | 'yamaguchi'
        | 'tokushima'
        | 'kagawa'
        | 'ehime'
        | 'kochi'
        | 'fukuoka'
        | 'saga'
        | 'nagasaki'
        | 'kumamoto'
        | 'oita'
        | 'miyazaki'
        | 'kagoshima'
        | 'okinawa'
        | null;
      status: components['schemas']['UserStatus'];
      /**
       * Format: date-time
       * @description 登録日時
       */
      created_at: string;
      /**
       * Format: date-time
       * @description 最終ログイン日時（プロバイダーのうち最も新しいもの）
       */
      last_login_at: string | null;
    };
    /** @description 利用状態ごとの件数（キーワードの絞り込みのあと） */
    AdminUserCounts: {
      /** @description すべて */
      all: number;
      /** @description 利用中 */
      active: number;
      /** @description 利用停止 */
      suspended: number;
    };
    /** @description 利用停止の記録 */
    UserSuspension: {
      /** @description 利用停止の理由 */
      reason: string;
      /**
       * Format: date-time
       * @description 利用停止した日時
       */
      suspended_at: string;
      /** @description 利用停止した管理サイトのアカウントの名前（アカウントを消したら null） */
      staff_name: string | null;
    };
    /** @description 管理サイトで見る利用者の詳細 */
    AdminUserDetail: components['schemas']['AdminUser'] & {
      /**
       * @description 体感の傾向
       * @enum {string}
       */
      temperature_tendency: 'heat_sensitive' | 'normal' | 'cold_sensitive';
      /**
       * @description ライフスタイル
       * @enum {string|null}
       */
      lifestyle: 'desk_work' | 'active' | 'home' | null;
      /** @description 利用停止の記録（利用停止中でなければ null） */
      suspension: components['schemas']['UserSuspension'] | null;
    };
    /** @description 利用者への操作の記録 */
    UserOperation: {
      /**
       * Format: int64
       * @description 記録 ID
       */
      id: number;
      operation: components['schemas']['UserOperationType'];
      /** @description 利用停止の理由（利用停止のときだけ） */
      reason: string | null;
      /** @description 操作した管理サイトのアカウントの名前（アカウントを消したら null） */
      staff_name: string | null;
      /**
       * Format: date-time
       * @description 操作日時
       */
      operated_at: string;
    };
    /**
     * @description 管理サイトのアカウントへの操作（承認・拒否・権限の変更・利用停止・停止解除・再申請の許可）
     * @enum {string}
     */
    StaffOperationType: 'approved' | 'rejected' | 'role_changed' | 'suspended' | 'unsuspended' | 'reapply_allowed';
    /**
     * @description 操作した場所（管理サイト・Slack・最初の Administrator の登録）
     * @enum {string}
     */
    ApprovalChannel: 'admin_site' | 'slack' | 'bootstrap';
    /** @description 管理サイトのアカウントへの操作の記録 */
    StaffOperation: {
      /**
       * Format: int64
       * @description 記録 ID
       */
      id: number;
      /** @description 操作されたアカウント */
      staff: {
        /**
         * Format: int64
         * @description アカウント ID
         */
        id: number;
        /** @description 名前 */
        name: string | null;
        /** @description メールアドレス */
        email: string;
      };
      operation: components['schemas']['StaffOperationType'];
      /** @description 変える前の権限（権限の変更のときだけ） */
      from_role: components['schemas']['StaffRole'] | null;
      /** @description 変えたあとの権限（権限の変更のときだけ） */
      to_role: components['schemas']['StaffRole'] | null;
      /** @description 操作したアカウントの名前（最初の Administrator の登録・アカウントを消したときは null） */
      operator_name: string | null;
      channel: components['schemas']['ApprovalChannel'];
      /**
       * Format: date-time
       * @description 操作日時
       */
      operated_at: string;
    };
    /**
     * @description リッチテキストの本文（Tiptap の JSON の文書）。
     *     使える要素は、見出し・段落・太字・斜体・下線・箇条書き・番号付きのリスト・リンク（https だけ）・画像です。
     *     それ以外の要素・属性は、保存するときに `400`（`validation_error`）を返します。
     *     画像は、保存するときはアップロードした `key`、返すときは公開の URL を持ちます。
     */
    RichText: {
      /**
       * @description 文書の種類（いつも doc）
       * @enum {string}
       */
      type: 'doc';
      /** @description 文書の中身（ブロックの並び） */
      content: {
        [key: string]: unknown;
      }[];
    };
    /**
     * @description お知らせの公開の状態（下書き・公開予定・公開中・公開終了）
     * @enum {string}
     */
    AnnouncementStatus: 'draft' | 'scheduled' | 'published' | 'ended';
    /** @description お知らせの登録・更新の内容 */
    AnnouncementInput: {
      /** @description タイトル */
      title: string;
      body: components['schemas']['RichText'];
      /** @description 公開するか（false は下書き） */
      publish: boolean;
      /**
       * Format: date-time
       * @description 公開開始日時（未指定の場合は即時公開）
       */
      publish_start_at?: string | null;
      /**
       * Format: date-time
       * @description 公開終了日時（未指定の場合は無期限）
       */
      publish_end_at?: string | null;
    };
    /** @description 管理サイトで見るお知らせ（本文を除く） */
    AdminAnnouncementSummary: {
      /**
       * Format: int64
       * @description お知らせ ID
       */
      id: number;
      /** @description タイトル */
      title: string;
      status: components['schemas']['AnnouncementStatus'];
      /**
       * Format: date-time
       * @description 公開開始日時（下書きは null）
       */
      publish_start_at: string | null;
      /**
       * Format: date-time
       * @description 公開終了日時（無期限は null）
       */
      publish_end_at: string | null;
      /** @description 版（1 から始まる連番） */
      revision: number;
      /** @description 最後に更新したアカウントの名前（アカウントを消したら null） */
      updated_by: string | null;
      /**
       * Format: date-time
       * @description 最後に更新した日時
       */
      updated_at: string;
      /**
       * Format: int64
       * @description 楽観排他ロック用バージョン番号
       */
      version: number;
    };
    /** @description 管理サイトで見るお知らせ */
    AdminAnnouncement: components['schemas']['AdminAnnouncementSummary'] & {
      body: components['schemas']['RichText'];
    };
    /** @description 公開の状態ごとの件数 */
    AnnouncementCounts: {
      /** @description すべて */
      all: number;
      /** @description 下書き */
      draft: number;
      /** @description 公開予定 */
      scheduled: number;
      /** @description 公開中 */
      published: number;
      /** @description 公開終了 */
      ended: number;
    };
    /** @description お知らせの版（改定履歴） */
    AnnouncementRevision: {
      /** @description 版（1 から始まる連番） */
      revision: number;
      /** @description その版のタイトル */
      title: string;
      /** @description その版を保存したアカウントの名前（アカウントを消したら null） */
      updated_by: string | null;
      /**
       * Format: date-time
       * @description その版を保存した日時
       */
      updated_at: string;
    };
    /** @description 公開中のお知らせ（本文を除く） */
    AnnouncementSummary: {
      /**
       * Format: int64
       * @description お知らせ ID
       */
      id: number;
      /** @description タイトル */
      title: string;
      /**
       * Format: date-time
       * @description 公開開始日時
       */
      publish_start_at: string;
    };
    /** @description 公開中のお知らせ */
    Announcement: components['schemas']['AnnouncementSummary'] & {
      body: components['schemas']['RichText'];
    };
    /**
     * @description 利用規約（terms）・プライバシーポリシー（privacy）
     * @enum {string}
     */
    PolicyKind: 'terms' | 'privacy';
    /**
     * @description 版の状態（下書き・適用予定・適用中・過去の版）
     * @enum {string}
     */
    PolicyVersionStatus: 'draft' | 'scheduled' | 'published' | 'archived';
    /** @description 利用規約・プライバシーポリシーの下書きの内容 */
    PolicyVersionInput: {
      /** @description 変更の概要 */
      summary: string;
      body: components['schemas']['RichText'];
    };
    /** @description 利用規約・プライバシーポリシーの版（本文を除く） */
    PolicyVersionSummary: {
      /** @description 版の番号（1 から始まる連番） */
      number: number;
      status: components['schemas']['PolicyVersionStatus'];
      /**
       * Format: date
       * @description 適用開始日（下書きは null）
       */
      effective_on: string | null;
      /** @description 変更の概要 */
      summary: string;
      /** @description 最後に更新したアカウントの名前（アカウントを消したら null） */
      updated_by: string | null;
      /**
       * Format: date-time
       * @description 最後に更新した日時
       */
      updated_at: string;
      /**
       * Format: int64
       * @description 楽観排他ロック用バージョン番号
       */
      version: number;
    };
    /** @description 利用規約・プライバシーポリシーの版 */
    PolicyVersion: components['schemas']['PolicyVersionSummary'] & {
      body: components['schemas']['RichText'];
    };
    /** @description 適用中の利用規約・プライバシーポリシー */
    Policy: {
      kind: components['schemas']['PolicyKind'];
      /** @description 版の番号 */
      number: number;
      /**
       * Format: date
       * @description 適用開始日
       */
      effective_on: string;
      body: components['schemas']['RichText'];
    };
    /**
     * @description メンテナンスの状態（開始前・メンテナンス中・終了・取り消し）
     * @enum {string}
     */
    MaintenanceStatus: 'scheduled' | 'running' | 'finished' | 'cancelled';
    /** @description メンテナンス */
    Maintenance: {
      /**
       * Format: int64
       * @description メンテナンス ID
       */
      id: number;
      status: components['schemas']['MaintenanceStatus'];
      /**
       * Format: date-time
       * @description 開始日時
       */
      start_at: string;
      /**
       * Format: date-time
       * @description 終了の予定の日時（解除するまで続けるときは null）
       */
      end_at: string | null;
      /**
       * Format: date-time
       * @description 実際に終わった日時（終わっていなければ null）
       */
      ended_at: string | null;
      /** @description スマホアプリに出す文言 */
      message: string;
      /** @description 開始・予約したアカウントの名前（アカウントを消したら null） */
      created_by: string | null;
      /**
       * Format: date-time
       * @description 開始・予約した日時
       */
      created_at: string;
    };
    /** @description メンテナンス中の知らせ（スマホアプリに出す） */
    MaintenanceNotice: {
      /** @description スマホアプリに出す文言 */
      message: string;
      /**
       * Format: date-time
       * @description 終了の予定の日時（決まっていなければ null）
       */
      end_at: string | null;
    };
  };
  responses: {
    /** @description 成功時にレスポンスを返します。 */
    Success: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/json': components['schemas']['Message'];
      };
    };
    /** @description ジョブを受け付けました。 */
    JobAccepted: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/json': components['schemas']['JobAccepted'];
      };
    };
    /** @description リクエストが不正です（形式の誤り・業務ルール違反） */
    BadRequest: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        /**
         * @example {
         *       "message": "validation_error",
         *       "errors": [
         *         {
         *           "field": "items[0].name",
         *           "code": "too_long"
         *         }
         *       ]
         *     }
         */
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description 未認証（ログイン状態がない） */
    Unauthenticated: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        /**
         * @example {
         *       "message": "unauthenticated"
         *     }
         */
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description CSRF 対策の不合格 */
    Forbidden: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        /**
         * @example {
         *       "message": "forbidden"
         *     }
         */
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description 管理サイトのアカウントの権限が足りない（CSRF 対策の不合格は forbidden） */
    InsufficientRole: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description 管理サイトのアカウントの利用状態が、拒否・停止 */
    AccountNotActive: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        /**
         * @example {
         *       "message": "account_not_active"
         *     }
         */
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description リソースがない（ほかのユーザーのリソースも含む） */
    NotFound: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        /**
         * @example {
         *       "message": "not_found"
         *     }
         */
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description 楽観排他ロックの競合、現在の状態と衝突する操作、同じ冪等キーのリクエストが処理中 */
    Conflict: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description 回数制限の超過 */
    TooManyRequests: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        /**
         * @example {
         *       "message": "too_many_requests"
         *     }
         */
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description サーバーのエラー */
    InternalServerError: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        /**
         * @example {
         *       "message": "internal_server_error"
         *     }
         */
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description 認可サーバー・外部 API・キャッシュに接続できない */
    ServiceUnavailable: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        /**
         * @example {
         *       "message": "service_unavailable"
         *     }
         */
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description 利用者が利用停止中（理由は返さない） */
    AccountSuspended: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        /**
         * @example {
         *       "message": "account_suspended"
         *     }
         */
        'application/json': components['schemas']['Error'];
      };
    };
    /** @description メンテナンス中（スマホアプリに出す文言と、終了の予定の日時を返す）、または認可サーバー・外部 API・キャッシュに接続できない */
    UnderMaintenance: {
      headers: {
        [name: string]: unknown;
      };
      content: {
        'application/json': components['schemas']['Error'] & {
          maintenance?: components['schemas']['MaintenanceNotice'];
        };
      };
    };
  };
  parameters: {
    /** @description 利用者 ID */
    UserId: number;
    /** @description お知らせ ID */
    AnnouncementId: number;
    /** @description 利用規約（terms）・プライバシーポリシー（privacy） */
    PolicyKind: components['schemas']['PolicyKind'];
    /** @description 版の番号（1 から始まる連番） */
    PolicyVersionNumber: number;
    /** @description メンテナンス ID */
    MaintenanceId: number;
    /** @description 管理サイトのアカウント ID */
    StaffId: number;
    /** @description ページ番号 */
    Page: number;
    /** @description アイテム ID */
    ItemId: number;
    /** @description 着用履歴 ID */
    WearRecordId: number;
    /** @description 次ページ取得用の不透明カーソル（初回は省略可） */
    Cursor: string;
    /** @description 1 ページあたりの件数 */
    Limit: number;
    /** @description 操作ごとにクライアントが作る冪等キー（UUID など）。同じキーのリクエストには、最初の結果を返す。処理中は 409（duplicated_request） */
    IdempotencyKey: string;
    /** @description ソート順（既定は desc） */
    SortType: 'asc' | 'desc';
  };
  requestBodies: never;
  headers: never;
  pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
  login: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SocialAuthorization'];
      };
    };
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          /** @description Web アプリのときだけ、JWT とユーザー ID のクッキー（HttpOnly・Secure・SameSite=Strict） */
          'Set-Cookie'?: string;
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['LoginResult'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  logout: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 成功時にレスポンスを返します。 */
      200: {
        headers: {
          /** @description Web アプリのときだけ、JWT とユーザー ID のクッキーを削除する（同じ属性で有効期限を過去にする） */
          'Set-Cookie'?: string;
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Message'];
        };
      };
      401: components['responses']['Unauthenticated'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  getMe: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AuthMe'];
        };
      };
      401: components['responses']['Unauthenticated'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  deleteMe: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SocialAuthorization'];
      };
    };
    responses: {
      /** @description 成功時にレスポンスを返します。 */
      200: {
        headers: {
          /** @description Web アプリのときだけ、JWT とユーザー ID のクッキーを削除する（同じ属性で有効期限を過去にする） */
          'Set-Cookie'?: string;
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Message'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  getSettings: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Settings'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  updateSettings: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SettingsUpdate'];
      };
    };
    responses: {
      200: components['responses']['Success'];
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  listProviders: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['ProviderLink'][];
          };
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  createProvider: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SocialAuthorization'];
      };
    };
    responses: {
      /** @description 正常応答（連携したプロバイダー） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['ProviderLink'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  deleteProvider: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        provider: components['schemas']['Provider'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: components['responses']['Success'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  createUploads: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          /** @description アップロードする画像 */
          files: {
            /**
             * @description 画像の形式
             * @example image/jpeg
             */
            content_type: string;
          }[];
        };
      };
    };
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['Upload'][];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  createItemAnalysis: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          /** @description アップロードした画像のキー（本人がアップロードした画像。まとめて 1 回で解析する） */
          image_keys: string[];
        };
      };
    };
    responses: {
      202: components['responses']['JobAccepted'];
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  getJob: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description ジョブ ID */
        job_id: string;
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Job'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  createItems: {
    parameters: {
      query?: never;
      header: {
        /** @description 操作ごとにクライアントが作る冪等キー（UUID など）。同じキーのリクエストには、最初の結果を返す。処理中は 409（duplicated_request） */
        'Idempotency-Key': components['parameters']['IdempotencyKey'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          /** @description 登録するアイテム（1〜10 件） */
          items: components['schemas']['ItemCreate'][];
        };
      };
    };
    responses: {
      /** @description 正常応答（登録したアイテム） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['Item'][];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  listItems: {
    parameters: {
      query?: {
        /** @description キーワード */
        keyword?: string;
        /** @description カテゴリー（複数指定可） */
        categories?: ('tops' | 'bottoms' | 'outer' | 'shoes' | 'accessories')[];
        /** @description true のときはお気に入りだけ */
        is_favorite?: boolean;
        /** @description 並び替えの対象（既定は created_at） */
        sort?: 'created_at' | 'name' | 'last_worn_on';
        /** @description ソート順（既定は desc） */
        sort_type?: components['parameters']['SortType'];
        /** @description 次ページ取得用の不透明カーソル（初回は省略可） */
        cursor?: components['parameters']['Cursor'];
        /** @description 1 ページあたりの件数 */
        limit?: components['parameters']['Limit'];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            items: components['schemas']['ItemSummary'][];
            next_cursor: components['schemas']['NextCursor'];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  getItem: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description アイテム ID */
        id: components['parameters']['ItemId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Item'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  updateItem: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description アイテム ID */
        id: components['parameters']['ItemId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['ItemUpdate'];
      };
    };
    responses: {
      200: components['responses']['Success'];
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  favoriteItem: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description アイテム ID */
        id: components['parameters']['ItemId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          /** @description true で登録、false で解除（同じ値を送っても成功する） */
          is_favorite: boolean;
        };
      };
    };
    responses: {
      200: components['responses']['Success'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  deleteItem: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description アイテム ID */
        id: components['parameters']['ItemId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['VersionOnly'];
      };
    };
    responses: {
      200: components['responses']['Success'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  createItemProduct: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description アイテム ID */
        id: components['parameters']['ItemId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['VersionOnly'];
      };
    };
    responses: {
      /** @description 正常応答（商品情報を反映したアイテム） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Item'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  deleteItemProduct: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description アイテム ID */
        id: components['parameters']['ItemId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['VersionOnly'];
      };
    };
    responses: {
      200: components['responses']['Success'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  getWeatherForecast: {
    parameters: {
      query?: {
        /** @description 活動地域（省略時は利用設定の活動地域） */
        region?:
          | 'hokkaido'
          | 'aomori'
          | 'iwate'
          | 'miyagi'
          | 'akita'
          | 'yamagata'
          | 'fukushima'
          | 'ibaraki'
          | 'tochigi'
          | 'gunma'
          | 'saitama'
          | 'chiba'
          | 'tokyo'
          | 'kanagawa'
          | 'niigata'
          | 'toyama'
          | 'ishikawa'
          | 'fukui'
          | 'yamanashi'
          | 'nagano'
          | 'gifu'
          | 'shizuoka'
          | 'aichi'
          | 'mie'
          | 'shiga'
          | 'kyoto'
          | 'osaka'
          | 'hyogo'
          | 'nara'
          | 'wakayama'
          | 'tottori'
          | 'shimane'
          | 'okayama'
          | 'hiroshima'
          | 'yamaguchi'
          | 'tokushima'
          | 'kagawa'
          | 'ehime'
          | 'kochi'
          | 'fukuoka'
          | 'saga'
          | 'nagasaki'
          | 'kumamoto'
          | 'oita'
          | 'miyazaki'
          | 'kagoshima'
          | 'okinawa';
        /** @description 日付（今日・明日。省略時は今日） */
        date?: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['WeatherForecast'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  createSuggestion: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SuggestionCondition'];
      };
    };
    responses: {
      202: components['responses']['JobAccepted'];
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  createSuggestionRegeneration: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['SuggestionRegeneration'];
      };
    };
    responses: {
      202: components['responses']['JobAccepted'];
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  revertSuggestion: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: components['responses']['Success'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  getCurrentSuggestion: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['SuggestionSet'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  createWearRecord: {
    parameters: {
      query?: never;
      header: {
        /** @description 操作ごとにクライアントが作る冪等キー（UUID など）。同じキーのリクエストには、最初の結果を返す。処理中は 409（duplicated_request） */
        'Idempotency-Key': components['parameters']['IdempotencyKey'];
      };
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['WearRecordCreate'];
      };
    };
    responses: {
      /** @description 正常応答（登録した着用履歴） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['WearRecord'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  listWearRecords: {
    parameters: {
      query?: {
        /** @description 着用日 From */
        worn_on_from?: string;
        /** @description 着用日 To */
        worn_on_to?: string;
        /** @description 着用シーン（複数指定可） */
        scenes?: ('work' | 'holiday' | 'outing')[];
        /** @description 着用アイテム（複数指定可。いずれかを着用した履歴） */
        item_ids?: number[];
        /** @description 並び替えの対象（既定は worn_on） */
        sort?: 'worn_on';
        /** @description ソート順（既定は desc） */
        sort_type?: components['parameters']['SortType'];
        /** @description 次ページ取得用の不透明カーソル（初回は省略可） */
        cursor?: components['parameters']['Cursor'];
        /** @description 1 ページあたりの件数 */
        limit?: components['parameters']['Limit'];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            items: components['schemas']['WearRecord'][];
            next_cursor: components['schemas']['NextCursor'];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  listWearRecordCalendar: {
    parameters: {
      query: {
        /** @description 対象の月（YYYY-MM） */
        month: string;
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['WearCalendarDay'][];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  getWearRecord: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 着用履歴 ID */
        id: components['parameters']['WearRecordId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['WearRecord'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  updateWearRecord: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 着用履歴 ID */
        id: components['parameters']['WearRecordId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['WearRecordUpdate'];
      };
    };
    responses: {
      200: components['responses']['Success'];
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  updateWearRecordEvaluation: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 着用履歴 ID */
        id: components['parameters']['WearRecordId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['WearEvaluation'] & components['schemas']['VersionOnly'];
      };
    };
    responses: {
      200: components['responses']['Success'];
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  deleteWearRecord: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 着用履歴 ID */
        id: components['parameters']['WearRecordId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['VersionOnly'];
      };
    };
    responses: {
      200: components['responses']['Success'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['AccountSuspended'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['UnderMaintenance'];
    };
  };
  listAnnouncements: {
    parameters: {
      query?: {
        /** @description 1 ページあたりの件数 */
        limit?: components['parameters']['Limit'];
        /** @description ページ番号 */
        page?: components['parameters']['Page'];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['AnnouncementSummary'][];
            pager: components['schemas']['Pager'];
          };
        };
      };
      400: components['responses']['BadRequest'];
      500: components['responses']['InternalServerError'];
    };
  };
  getAnnouncement: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description お知らせ ID */
        id: components['parameters']['AnnouncementId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Announcement'];
        };
      };
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
    };
  };
  getPolicy: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用規約（terms）・プライバシーポリシー（privacy） */
        kind: components['parameters']['PolicyKind'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Policy'];
        };
      };
      400: components['responses']['BadRequest'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
    };
  };
  adminLogin: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AdminAuthorization'];
      };
    };
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          /** @description セッションのトークンとアカウント ID のクッキー（HttpOnly・Secure・SameSite=Strict、Path=/api/admin） */
          'Set-Cookie'?: string;
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['StaffMe'];
        };
      };
      400: components['responses']['BadRequest'];
      403: components['responses']['AccountNotActive'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
    };
  };
  adminLogout: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 成功時にレスポンスを返します。 */
      200: {
        headers: {
          /** @description セッションのトークンとアカウント ID のクッキーを削除する（同じ属性で有効期限を過去にする） */
          'Set-Cookie'?: string;
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Message'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['Forbidden'];
      500: components['responses']['InternalServerError'];
    };
  };
  getAdminMe: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['StaffMe'];
        };
      };
      401: components['responses']['Unauthenticated'];
      500: components['responses']['InternalServerError'];
    };
  };
  listStaffs: {
    parameters: {
      query?: {
        /** @description 利用状態で絞る（省略するとすべて） */
        status?: components['schemas']['StaffStatus'];
        /** @description 1 ページあたりの件数 */
        limit?: components['parameters']['Limit'];
        /** @description ページ番号 */
        page?: components['parameters']['Page'];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['Staff'][];
            pager: components['schemas']['Pager'];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      500: components['responses']['InternalServerError'];
    };
  };
  storeDebugStaff: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答（登録したアカウント） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Staff'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      500: components['responses']['InternalServerError'];
    };
  };
  storeStaffApproval: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 管理サイトのアカウント ID */
        id: components['parameters']['StaffId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          result: components['schemas']['ApprovalResult'];
        };
      };
    };
    responses: {
      /** @description 正常応答（承認・拒否したあとのアカウント） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Staff'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  handleSlackInteraction: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/x-www-form-urlencoded': {
          /** @description Slack の操作の内容（JSON の文字列） */
          payload: string;
        };
      };
    };
    responses: {
      /** @description 受け付けた（本文は空） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content?: never;
      };
      401: components['responses']['Unauthenticated'];
      500: components['responses']['InternalServerError'];
    };
  };
  listAdminUsers: {
    parameters: {
      query?: {
        /** @description 探す文字列（利用者 ID・メールアドレス） */
        keyword?: string;
        /** @description 利用状態で絞る（省略するとすべて） */
        status?: components['schemas']['UserStatus'];
        /** @description 1 ページあたりの件数 */
        limit?: components['parameters']['Limit'];
        /** @description ページ番号 */
        page?: components['parameters']['Page'];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['AdminUser'][];
            pager: components['schemas']['Pager'];
            counts: components['schemas']['AdminUserCounts'];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      500: components['responses']['InternalServerError'];
    };
  };
  getAdminUser: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用者 ID */
        id: components['parameters']['UserId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdminUserDetail'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
    };
  };
  storeUserSuspension: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用者 ID */
        id: components['parameters']['UserId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          /** @description 利用停止の理由（管理サイトの中だけで使う） */
          reason: string;
        };
      };
    };
    responses: {
      /** @description 正常応答（利用停止したあとの利用者） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdminUserDetail'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  deleteUserSuspension: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用者 ID */
        id: components['parameters']['UserId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答（停止を解除したあとの利用者） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdminUserDetail'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  deleteUserSessions: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用者 ID */
        id: components['parameters']['UserId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      200: components['responses']['Success'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
    };
  };
  listUserOperations: {
    parameters: {
      query?: {
        /** @description 1 ページあたりの件数 */
        limit?: components['parameters']['Limit'];
        /** @description ページ番号 */
        page?: components['parameters']['Page'];
      };
      header?: never;
      path: {
        /** @description 利用者 ID */
        id: components['parameters']['UserId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['UserOperation'][];
            pager: components['schemas']['Pager'];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
    };
  };
  listAdminAnnouncements: {
    parameters: {
      query?: {
        /** @description 公開の状態で絞る（省略するとすべて） */
        status?: components['schemas']['AnnouncementStatus'];
        /** @description 1 ページあたりの件数 */
        limit?: components['parameters']['Limit'];
        /** @description ページ番号 */
        page?: components['parameters']['Page'];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['AdminAnnouncementSummary'][];
            pager: components['schemas']['Pager'];
            counts: components['schemas']['AnnouncementCounts'];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      500: components['responses']['InternalServerError'];
    };
  };
  storeAnnouncement: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AnnouncementInput'];
      };
    };
    responses: {
      /** @description 正常応答（登録したお知らせ） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdminAnnouncement'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      500: components['responses']['InternalServerError'];
    };
  };
  getAdminAnnouncement: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description お知らせ ID */
        id: components['parameters']['AnnouncementId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdminAnnouncement'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
    };
  };
  updateAnnouncement: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description お知らせ ID */
        id: components['parameters']['AnnouncementId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['AnnouncementInput'] & components['schemas']['VersionOnly'];
      };
    };
    responses: {
      /** @description 正常応答（更新したお知らせ） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['AdminAnnouncement'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  listAnnouncementRevisions: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description お知らせ ID */
        id: components['parameters']['AnnouncementId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['AnnouncementRevision'][];
          };
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
    };
  };
  listPolicyVersions: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用規約（terms）・プライバシーポリシー（privacy） */
        kind: components['parameters']['PolicyKind'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['PolicyVersionSummary'][];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      500: components['responses']['InternalServerError'];
    };
  };
  storePolicyVersion: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用規約（terms）・プライバシーポリシー（privacy） */
        kind: components['parameters']['PolicyKind'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['PolicyVersionInput'];
      };
    };
    responses: {
      /** @description 正常応答（作った下書き） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PolicyVersion'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  getPolicyVersion: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用規約（terms）・プライバシーポリシー（privacy） */
        kind: components['parameters']['PolicyKind'];
        /** @description 版の番号（1 から始まる連番） */
        number: components['parameters']['PolicyVersionNumber'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PolicyVersion'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
    };
  };
  updatePolicyVersion: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用規約（terms）・プライバシーポリシー（privacy） */
        kind: components['parameters']['PolicyKind'];
        /** @description 版の番号（1 から始まる連番） */
        number: components['parameters']['PolicyVersionNumber'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': components['schemas']['PolicyVersionInput'] & components['schemas']['VersionOnly'];
      };
    };
    responses: {
      /** @description 正常応答（更新した下書き） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PolicyVersion'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  storePolicyPublication: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 利用規約（terms）・プライバシーポリシー（privacy） */
        kind: components['parameters']['PolicyKind'];
        /** @description 版の番号（1 から始まる連番） */
        number: components['parameters']['PolicyVersionNumber'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          /**
           * Format: date
           * @description 適用開始日（今日以降）
           */
          effective_on: string;
          /**
           * Format: int64
           * @description 楽観排他ロック用バージョン番号
           */
          version: number;
        };
      };
    };
    responses: {
      /** @description 正常応答（公開した版） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['PolicyVersion'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  createAdminUploads: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          /** @description アップロードする画像 */
          files: {
            /**
             * @description 画像の形式
             * @example image/jpeg
             */
            content_type: string;
          }[];
        };
      };
    };
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['Upload'][];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      500: components['responses']['InternalServerError'];
    };
  };
  updateStaff: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 管理サイトのアカウント ID */
        id: components['parameters']['StaffId'];
      };
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          role: components['schemas']['StaffRole'];
        };
      };
    };
    responses: {
      /** @description 正常応答（変えたあとのアカウント） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Staff'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  storeStaffSuspension: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 管理サイトのアカウント ID */
        id: components['parameters']['StaffId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答（停止したあとのアカウント） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Staff'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  deleteStaffSuspension: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 管理サイトのアカウント ID */
        id: components['parameters']['StaffId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答（解除したあとのアカウント） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Staff'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  storeStaffReapplication: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description 管理サイトのアカウント ID */
        id: components['parameters']['StaffId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答（許可したあとのアカウント） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Staff'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  listStaffOperations: {
    parameters: {
      query?: {
        /** @description 操作で絞る（省略するとすべて） */
        operation?: components['schemas']['StaffOperationType'];
        /** @description 操作されたアカウントで絞る */
        staff_id?: number;
        /** @description 1 ページあたりの件数 */
        limit?: components['parameters']['Limit'];
        /** @description ページ番号 */
        page?: components['parameters']['Page'];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            data: components['schemas']['StaffOperation'][];
            pager: components['schemas']['Pager'];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      500: components['responses']['InternalServerError'];
    };
  };
  listMaintenances: {
    parameters: {
      query?: {
        /** @description 1 ページあたりの件数 */
        limit?: components['parameters']['Limit'];
        /** @description ページ番号 */
        page?: components['parameters']['Page'];
      };
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答 */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': {
            running: components['schemas']['Maintenance'] | null;
            data: components['schemas']['Maintenance'][];
            pager: components['schemas']['Pager'];
          };
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      500: components['responses']['InternalServerError'];
    };
  };
  storeMaintenance: {
    parameters: {
      query?: never;
      header?: never;
      path?: never;
      cookie?: never;
    };
    requestBody: {
      content: {
        'application/json': {
          /**
           * Format: date-time
           * @description 開始日時（省略するとすぐに開始）
           */
          start_at?: string;
          /**
           * Format: date-time
           * @description 終了日時（省略すると解除するまで続ける）
           */
          end_at?: string;
          /** @description スマホアプリに出す文言 */
          message: string;
        };
      };
    };
    responses: {
      /** @description 正常応答（開始・予約したメンテナンス） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Maintenance'];
        };
      };
      400: components['responses']['BadRequest'];
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  finishMaintenance: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description メンテナンス ID */
        id: components['parameters']['MaintenanceId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答（解除したメンテナンス） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Maintenance'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
  cancelMaintenance: {
    parameters: {
      query?: never;
      header?: never;
      path: {
        /** @description メンテナンス ID */
        id: components['parameters']['MaintenanceId'];
      };
      cookie?: never;
    };
    requestBody?: never;
    responses: {
      /** @description 正常応答（取り消したメンテナンス） */
      200: {
        headers: {
          [name: string]: unknown;
        };
        content: {
          'application/json': components['schemas']['Maintenance'];
        };
      };
      401: components['responses']['Unauthenticated'];
      403: components['responses']['InsufficientRole'];
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
    };
  };
}
