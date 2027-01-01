/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { cx } from '@/shared/lib/cx';
import { PANEL } from '@/shared/lib/ui-styles';

import { MOCK_BODY } from '../lib/mock-contents';
import { EditorToolbar } from './EditorToolbar';

type RichTextEditorProps = {
  /** 本文の名前（読み上げ用） */
  label: string;
  /** 編集できるか（できなければ表示だけ） */
  editable: boolean;
};

/**
 * 本文の編集欄のコンポーネントです。
 * 実装では Tiptap にする想定で、モックでは仮の本文を出します。
 *
 * @param props - 名前・編集できるか
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function RichTextEditor({ label, editable }: RichTextEditorProps) {
  return (
    <div className={cx(PANEL, 'overflow-hidden')}>
      {editable && <EditorToolbar />}
      <div
        role="textbox"
        aria-label={label}
        aria-multiline
        aria-readonly={!editable}
        contentEditable={editable}
        suppressContentEditableWarning
        className="min-h-[360px] px-8 py-6 text-base leading-relaxed outline-none"
      >
        {MOCK_BODY.map((block) => (
          <section key={block.heading} className="mb-6">
            <h3 className="mb-2 text-lg font-bold">{block.heading}</h3>
            <p>{block.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
