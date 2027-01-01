/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ArrowLeft } from 'lucide-react';

import { BUTTON_PRIMARY, BUTTON_SECONDARY, INPUT, LABEL, PANEL } from '@/shared/lib/ui-styles';

import { MOCK_ANNOUNCEMENT_BODY } from '../lib/mock-contents';
import type { AnnouncementRow } from '../types/content';
import { RichTextEditor } from './RichTextEditor';

/**
 * 一覧の日時（2027/01/10 02:00）を、日時の入力欄の値（2027-01-10T02:00）にします。
 *
 * @param value - 一覧の日時（無ければ null）
 * @returns 入力欄の値（無ければ空）
 */
function toInputValue(value: string | null): string {
  return value === null ? '' : value.replaceAll('/', '-').replace(' ', 'T');
}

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
        {isNew ? 'お知らせ登録' : 'お知らせ編集'}
      </h1>
      <section className={`${PANEL} mt-8 px-8 py-6`}>
        <h2 className="text-lg font-bold">公開の設定</h2>
        <div className="mt-4 grid grid-cols-[280px_280px_1fr_auto] items-end gap-4">
          <div>
            <label className={LABEL} htmlFor="announcement-start">
              公開開始日時（未指定の場合は即時公開）
            </label>
            <input
              id="announcement-start"
              type="datetime-local"
              defaultValue={isNew ? '' : toInputValue(target.publishAt)}
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="announcement-end">
              公開終了日時（未指定の場合は無期限）
            </label>
            <input
              id="announcement-end"
              type="datetime-local"
              defaultValue={isNew ? '' : toInputValue(target.endAt)}
              className={INPUT}
            />
          </div>
          <p className="pb-2.5 text-sm text-text-muted">
            {!isNew && `保存すると、第 ${target.version + 1} 版になります。`}
          </p>
          <div className="flex gap-3">
            <button type="button" onClick={() => onSave(false)} className={BUTTON_SECONDARY}>
              下書きを保存
            </button>
            <button type="button" onClick={() => onSave(true)} className={BUTTON_PRIMARY}>
              公開する
            </button>
          </div>
        </div>
      </section>
      <div className="mt-6 flex flex-col gap-6">
        <div>
          <label className={LABEL} htmlFor="announcement-title">
            タイトル
          </label>
          <input id="announcement-title" defaultValue={isNew ? '' : target.title} className={INPUT} />
        </div>
        <RichTextEditor label="本文" editable body={isNew ? [] : (MOCK_ANNOUNCEMENT_BODY[target.id] ?? [])} />
      </div>
    </>
  );
}
