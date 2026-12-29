/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

type PolicyPageProps = {
  title: string;
};

/**
 * 利用規約・プライバシーポリシーの固定のページのコンポーネントです（#50、スマホアプリが、アプリ内のブラウザで開きます）。
 * 文面は公開の前に作るため、いまは準備中の案内を出します。
 *
 * @param props - 見出し
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function PolicyPage({ title }: PolicyPageProps) {
  return (
    <main className="mx-auto w-full max-w-120 px-4 py-6">
      <h1 className="mb-4 text-2xl font-extrabold">{title}</h1>
      <p>{title}は、サービスの公開の前に掲載します。</p>
    </main>
  );
}
