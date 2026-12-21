import { Down, Loop, Next, Point, Screen, Section, Step } from "./components";
import { flowImages } from "./flowImages";

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto flex flex-col gap-12">
        <header>
          <h1 className="text-2xl font-bold text-slate-900">cloop UI Flow</h1>
          <p className="text-sm text-gray-600 mt-1">
            スマホアプリの画面フロー。キャプチャはモックデータの画面です。矢印の文字は、次の画面に進む操作です。
          </p>
        </header>

        {/* 起動 */}
        <Section title="起動・ログイン" entry="アプリの起動" accent="violet">
          <Screen title="スプラッシュ" path="/" image={flowImages.splash} accent="violet" note="ロゴをタップすると待たずに進む" />
          <Step>
            <Next label="1 秒後に自動" tone="text-violet-600" />
            <Screen
              title="ログイン"
              path="/login"
              image={flowImages.login}
              accent="violet"
              note="Google・LINE・Amazon・Facebook・X でログイン"
            />
          </Step>
          <Step>
            <Next label="ログイン" tone="text-violet-600" />
            <Point title="ホーム" description="ボトムタブへ" accent="indigo" />
          </Step>
        </Section>

        {/* ボトムタブ */}
        <Section title="ボトムタブ" entry="4 つのタブで切り替え" accent="indigo">
          <div className="flex flex-col items-center gap-2">
            <Screen
              title="ホーム"
              path="/home"
              image={flowImages.home}
              accent="indigo"
              large
              note="今日の天気・気温の変化／コーディネートを提案／クローゼット・着用履歴へのショートカット"
            />
            <Down label="コーディネートを提案" tone="text-amber-600" />
            <div className="text-xs text-gray-600">→ コーディネート提案</div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Screen
              title="クローゼット"
              path="/closet"
              image={flowImages.closet}
              accent="emerald"
              large
              note="検索・カテゴリの絞り込み"
            />
            <Down label="＋／アイテムをタップ" tone="text-emerald-600" />
            <div className="text-xs text-gray-600">→ アイテム登録・アイテム詳細</div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Screen
              title="着用履歴"
              path="/history"
              image={flowImages.history}
              accent="rose"
              large
              note="検索・絞り込み（1 件以上のとき）"
            />
            <Down label="履歴／カレンダー" tone="text-rose-600" />
            <div className="text-xs text-gray-600">→ 着用履歴の詳細・カレンダー</div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Screen
              title="マイページ"
              path="/mypage"
              image={flowImages.mypage}
              accent="cyan"
              large
              note="ログイン方法の連携・利用設定・ログアウト・退会"
            />
            <Down label="ログアウト" tone="text-cyan-600" />
            <div className="text-xs text-gray-600">→ ログイン</div>
          </div>
        </Section>

        {/* コーディネート提案 */}
        <Section title="コーディネート提案" entry="ホームの「コーディネートを提案」から" accent="amber">
          <Screen
            title="提案条件の入力"
            path="/suggest"
            image={flowImages.suggestConditions}
            accent="amber"
            note="着用予定日・活動地域・着用シーン・着用したい／避けたいアイテム"
          />
          <Step>
            <Next label="提案する" tone="text-amber-600" />
            <Screen title="コーディネート提案中" path="/suggest/analyzing" image={flowImages.suggestAnalyzing} accent="amber" />
          </Step>
          <Step>
            <Next label="自動" tone="text-amber-600" />
            <Screen
              title="コーディネート提案"
              path="/suggest/proposal"
              image={flowImages.suggestProposal}
              accent="amber"
              note="全身コーディネートの切り替え／カテゴリ別の候補で入れ替え"
            />
          </Step>
          <Step>
            <Next label="この組み合わせにする" tone="text-amber-600" />
            <div className="flex flex-col gap-2">
              <Screen
                title="提案結果・再提案"
                path="/suggest/result"
                image={flowImages.suggestResult}
                accent="amber"
                note="提案理由"
              />
              <Loop label="全体／特定アイテムを変更／維持して再提案" />
            </div>
          </Step>
          <Step>
            <Next label="この服装で着用履歴に登録" tone="text-amber-600" />
            <Screen
              title="着用履歴の登録"
              path="/suggest/record"
              image={flowImages.suggestRecord}
              accent="amber"
              note="暑さ／寒さ・満足度・メモ（任意）"
            />
          </Step>
          <Step>
            <Next label="登録する" tone="text-amber-600" />
            <Point title="ホーム" description="着用履歴に追加" accent="indigo" />
          </Step>
        </Section>

        {/* アイテム登録 */}
        <Section title="アイテム登録" entry="クローゼットの「＋」から" accent="emerald">
          <Screen title="登録方法の選択" path="/items/new" image={flowImages.itemMethod} accent="emerald" />
          <Step>
            <Next label="撮影／画像を選択" tone="text-emerald-600" />
            <div className="flex flex-col gap-4">
              <Screen title="撮影" path="/items/new/camera" image={flowImages.itemCamera} accent="emerald" />
              <Screen
                title="画像の選択"
                path="/items/new/album"
                image={flowImages.itemAlbum}
                accent="emerald"
                note="複数枚選べる（10 枚まで）"
              />
            </div>
          </Step>
          <Step>
            <Next label="撮影／選択" tone="text-emerald-600" />
            <Screen
              title="画像の確認"
              path="/items/new/confirm"
              image={flowImages.itemConfirm}
              accent="emerald"
              note="「＋」で画像を追加"
            />
          </Step>
          <Step>
            <Next label="解析する" tone="text-emerald-600" />
            <Screen title="AI 画像解析中" path="/items/new/analyzing" image={flowImages.itemAnalyzing} accent="emerald" />
          </Step>
          <Step>
            <Next label="自動" tone="text-emerald-600" />
            <Screen
              title="登録対象の選択"
              path="/items/new/select"
              image={flowImages.itemSelect}
              accent="emerald"
              note="検出したアイテムから選ぶ"
            />
          </Step>
          <Step>
            <Next label="選択したアイテムで進む" tone="text-emerald-600" />
            <Screen title="情報の確認・編集" path="/items/new/edit" image={flowImages.itemEdit} accent="emerald" />
          </Step>
          <Step>
            <Next label="登録する" tone="text-emerald-600" />
            <Screen
              title="登録完了"
              path="/items/new/complete"
              image={flowImages.itemComplete}
              accent="emerald"
              note="続けて登録する／クローゼット一覧へ"
            />
          </Step>
        </Section>

        {/* アイテム詳細 */}
        <Section title="アイテム詳細" entry="クローゼットのアイテムをタップ" accent="emerald">
          <Screen
            title="アイテム詳細"
            path="/items/[id]"
            image={flowImages.itemDetail}
            accent="emerald"
            note="写真の切り替え・お気に入り・削除（メニュー）"
          />
          {/* アイテム詳細の操作（どちらもアイテム詳細から。完了後はアイテム詳細に戻る） */}
          <div className="flex flex-col gap-4">
            <Step>
              <Next label="編集" tone="text-emerald-600" />
              <Screen
                title="アイテムを編集"
                image={flowImages.itemEditDialog}
                accent="emerald"
                note="ダイアログ。購入価格・購入日も入力できる。保存するとアイテム詳細に戻る"
              />
            </Step>
            <Step>
              <Next label="商品情報を取得" tone="text-emerald-600" />
              <Screen
                title="商品情報を検索中"
                image={flowImages.itemSearching}
                accent="emerald"
                note="アイテム詳細に重ねて表示。楽天市場・Yahoo!ショッピングで検索し、取得した商品情報でアイテム情報を上書き"
              />
            </Step>
          </div>
        </Section>

        {/* 着用履歴 */}
        <Section title="着用履歴" entry="着用履歴タブから" accent="rose">
          <Screen title="着用履歴" path="/history" image={flowImages.history} accent="rose" />
          <Step>
            <Next label="カレンダーのアイコン" tone="text-rose-600" />
            <Screen
              title="着用履歴（カレンダー）"
              path="/wear/calendar"
              image={flowImages.wearCalendar}
              accent="rose"
              note="月の切り替え"
            />
          </Step>
          <Step>
            <Next label="履歴／着用のある日をタップ" tone="text-rose-600" />
            <Screen
              title="着用履歴の詳細"
              path="/wear/[id]"
              image={flowImages.wearDetail}
              accent="rose"
              note="着用アイテム・着用情報・天気・評価"
            />
          </Step>
          <Step>
            <Next label="着用アイテムをタップ" tone="text-rose-600" />
            <Point title="アイテム詳細" description="クローゼットに残っているアイテムのみ" accent="emerald" />
          </Step>
        </Section>
      </div>
    </div>
  );
}
