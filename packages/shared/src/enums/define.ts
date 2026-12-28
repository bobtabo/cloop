/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 区分値の 1 件。
 * コードは DB・API に保存・送受信する値、表示名は画面に出す値。
 */
export type EnumItem<Code extends string> = {
  readonly code: Code;
  readonly label: string;
};

/**
 * 区分値の定義。
 * 並び順は items の順とする。
 */
export type EnumDefinition<Code extends string, Item extends EnumItem<Code>> = {
  /** 並び順どおりの区分値。 */
  readonly items: readonly Item[];
  /** 並び順どおりのコード。 */
  readonly codes: readonly Code[];
  /** 区分値のコードかどうか。 */
  is(value: unknown): value is Code;
  /** コードから区分値を取る。 */
  get(code: Code): Item;
  /** コードから表示名を取る。 */
  label(code: Code): string;
};

/**
 * 区分値を定義します。
 * コードは英小文字の snake_case とし、一度使ったコードは変えません（DB に保存されるためです）。
 *
 * @param items - 区分値の一覧（コード・表示名など）
 * @returns 区分値の定義
 */
export function defineEnum<const Item extends EnumItem<string>>(
  items: readonly Item[],
): EnumDefinition<Item['code'], Item> {
  type Code = Item['code'];
  // 呼び出し側の値を書き換えても定義が変わらないよう、各区分値を複製して変更できないようにする
  const frozenItems = Object.freeze(items.map((item) => Object.freeze({ ...item }) as Item));
  const byCode = new Map<string, Item>();
  for (const item of frozenItems) {
    if (!/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/.test(item.code)) {
      throw new Error(`区分値のコードは英小文字の snake_case にしてください: ${item.code}`);
    }
    if (byCode.has(item.code)) {
      throw new Error(`区分値のコードが重複しています: ${item.code}`);
    }
    byCode.set(item.code, item);
  }
  const codes = Object.freeze(frozenItems.map((item) => item.code as Code));
  const get = (code: Code): Item => {
    const item = byCode.get(code);
    if (!item) {
      throw new Error(`区分値にないコードです: ${String(code)}`);
    }
    return item;
  };

  return Object.freeze({
    items: frozenItems,
    codes,
    is: (value: unknown): value is Code => typeof value === 'string' && byCode.has(value),
    get,
    label: (code: Code): string => get(code).label,
  });
}

/** 区分値の定義からコードの型を取り出す。 */
export type CodeOf<Definition> = Definition extends { readonly codes: readonly (infer Code)[] } ? Code : never;
