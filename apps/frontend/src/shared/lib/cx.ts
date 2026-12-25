/** クラス名をつなぐ。偽の値は除く。 */
export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(' ');
}
