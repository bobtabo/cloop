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
     * @description ログイン中のプロバイダーとアバターの URL を返します。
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
       *     - too_many_requests: 回数制限の超過
       *     - internal_server_error: 想定外のエラー
       *     - service_unavailable: 外部サービスに接続できない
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
        | 'too_many_requests'
        | 'internal_server_error'
        | 'service_unavailable';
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
    };
    /** @description ログイン中のユーザー（マイページ上部） */
    AuthMe: {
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
  };
  parameters: {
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
      503: components['responses']['ServiceUnavailable'];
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
      503: components['responses']['ServiceUnavailable'];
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
      500: components['responses']['InternalServerError'];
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
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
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
      500: components['responses']['InternalServerError'];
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
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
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
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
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
      500: components['responses']['InternalServerError'];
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
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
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
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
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
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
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
      500: components['responses']['InternalServerError'];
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
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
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
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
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
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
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
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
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
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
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
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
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
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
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
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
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
      404: components['responses']['NotFound'];
      429: components['responses']['TooManyRequests'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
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
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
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
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
      503: components['responses']['ServiceUnavailable'];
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
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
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
      500: components['responses']['InternalServerError'];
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
      500: components['responses']['InternalServerError'];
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
      404: components['responses']['NotFound'];
      500: components['responses']['InternalServerError'];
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
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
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
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
      500: components['responses']['InternalServerError'];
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
      404: components['responses']['NotFound'];
      409: components['responses']['Conflict'];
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
}
