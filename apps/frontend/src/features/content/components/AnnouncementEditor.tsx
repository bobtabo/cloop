/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ArrowLeft } from 'lucide-react';

import { BUTTON_PRIMARY, BUTTON_SECONDARY, INPUT, LABEL, PANEL } from '@/shared/lib/ui-styles';

import type { AnnouncementRow } from '../types/content';
import { RichTextEditor } from './RichTextEditor';

type AnnouncementEditorProps = {
  /** 編集するお知らせ（新しく作るときは new） */
  target: AnnouncementRow | 'new';
  /** 一覧へ戻るときの処理 */
  onBack: () => void;
  /** 保存するときの処理 */
  onSave: (publish: boolean) => void;
};

/**
 * お知らせの編集の画面のコンポーネントです。
 *
 * @param props - お知らせ・戻る・保存の処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function AnnouncementEditor({ target, onBack, onSave }: AnnouncementEditorProps) {
  const isNew = target === 'new';
  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 text-base text-text-muted hover:text-text"
      >
        <ArrowLeft className="size-5" aria-hidden />
        お知らせの一覧へ戻る
      </button>
      <h1 className="mt-6 text-[34px] leading-none font-bold tracking-wide">
        {isNew ? 'お知らせを作る' : 'お知らせを編集'}
      </h1>
      <div className="mt-10 grid grid-cols-[1fr_340px] items-start gap-8">
        <div className="flex flex-col gap-6">
          <div>
            <label className={LABEL} htmlFor="announcement-title">
              タイトル
            </label>
            <input id="announcement-title" defaultValue={isNew ? '' : target.title} className={INPUT} />
          </div>
          <RichTextEditor label="本文" editable />
        </div>
        <aside className={`${PANEL} flex flex-col gap-5 p-6`}>
          <h2 className="text-lg font-bold">公開の設定</h2>
          <div>
            <label className={LABEL} htmlFor="announcement-start">
              公開の開始
            </label>
            <input id="announcement-start" type="datetime-local" className={INPUT} />
          </div>
          <div>
            <label className={LABEL} htmlFor="announcement-end">
              公開の終了（空ならずっと出す）
            </label>
            <input id="announcement-end" type="datetime-local" className={INPUT} />
          </div>
          {!isNew && <p className="text-sm text-text-muted">保存すると、第 {target.version + 1} 版になります。</p>}
          <div className="flex flex-col gap-3">
            <button type="button" onClick={() => onSave(true)} className={BUTTON_PRIMARY}>
              公開する
            </button>
            <button type="button" onClick={() => onSave(false)} className={BUTTON_SECONDARY}>
              下書きを保存
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
