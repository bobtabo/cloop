/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Bold, Heading2, Image, Italic, Link, List, ListOrdered, Quote, Redo2, Undo2 } from 'lucide-react';

/** ツールバーのボタン（区切りは null）。 */
const TOOLS = [
  { label: '太字', icon: Bold },
  { label: '斜体', icon: Italic },
  { label: '見出し', icon: Heading2 },
  null,
  { label: '箇条書き', icon: List },
  { label: '番号付きの箇条書き', icon: ListOrdered },
  { label: '引用', icon: Quote },
  null,
  { label: 'リンク', icon: Link },
  { label: '画像', icon: Image },
  null,
  { label: '元に戻す', icon: Undo2 },
  { label: 'やり直す', icon: Redo2 },
] as const;

/**
 * 本文の編集のツールバーのコンポーネントです（モックのため、押しても何もしない）。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function EditorToolbar() {
  return (
    <div role="toolbar" aria-label="本文の書式" className="flex items-center gap-1 border-b border-border px-3 py-2">
      {TOOLS.map((tool, index) =>
        tool === null ? (
          <span key={`sep-${index}`} className="mx-2 h-6 w-px bg-border" aria-hidden />
        ) : (
          <button
            key={tool.label}
            type="button"
            title={tool.label}
            aria-label={tool.label}
            className="rounded-md p-2 text-text-muted hover:bg-primary-soft hover:text-primary"
          >
            <tool.icon className="size-5" />
          </button>
        ),
      )}
    </div>
  );
}
