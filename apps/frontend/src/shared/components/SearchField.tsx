/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Search } from 'lucide-react';

type SearchFieldProps = {
  /** 入力欄の名前（読み上げ用） */
  label: string;
  /** 入力欄に薄く出す例 */
  placeholder: string;
  /** 入力した文字 */
  value: string;
  /** 入力したときの処理 */
  onChange: (value: string) => void;
};

/**
 * キーワードで探す入力欄のコンポーネントです。
 *
 * @param props - 名前・例・入力した文字・入力したときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SearchField({ label, placeholder, value, onChange }: SearchFieldProps) {
  return (
    <label className="relative block w-[360px]">
      <span className="sr-only">{label}</span>
      <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-text-muted" aria-hidden />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-border-control bg-surface py-2.5 pr-4 pl-11 text-base shadow-control placeholder:text-text-muted/70"
      />
    </label>
  );
}
