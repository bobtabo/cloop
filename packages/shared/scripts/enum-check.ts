import {
  Category,
  Color,
  ExternalService,
  Feeling,
  Lifestyle,
  Provider,
  Region,
  Scene,
  TemperatureTendency,
  Thickness,
  WeatherCondition,
} from '../src';

/** OpenAPI の中で見つけた enum。name は項目名（プロパティ・パラメーター）またはスキーマ名。 */
export type FoundEnum = { path: string; name: string; values: readonly unknown[] };

/** 項目名と区分値の対応。ここにない項目名の enum（並び順・ジョブの状態など）は、API の仕様で決めた値として照合しない。 */
export const enumByName: Record<string, { readonly codes: readonly string[] }> = {
  category: Category,
  categories: Category,
  item_category: Category,
  color: Color,
  thickness: Thickness,
  service: ExternalService,
  scene: Scene,
  scenes: Scene,
  feeling: Feeling,
  weather_condition: WeatherCondition,
  region: Region,
  temperature_tendency: TemperatureTendency,
  lifestyle: Lifestyle,
  Provider: Provider,
};

/** OpenAPI のドキュメントから enum をすべて集める。 */
export function collectEnums(spec: unknown): FoundEnum[] {
  const found: FoundEnum[] = [];
  const walk = (node: unknown, path: string[], name: string): void => {
    if (Array.isArray(node)) {
      node.forEach((child, index) => {
        // パラメーターは name を項目名にする
        const childName =
          child && typeof child === 'object' && 'name' in child && typeof child.name === 'string' ? child.name : name;
        walk(child, [...path, String(index)], childName);
      });
      return;
    }
    if (!node || typeof node !== 'object') {
      return;
    }
    const record = node as Record<string, unknown>;
    if (Array.isArray(record.enum)) {
      found.push({ path: path.join('.'), name, values: record.enum });
    }
    for (const [key, child] of Object.entries(record)) {
      // schema・items・allOf などの入れ物は項目名を引き継ぐ
      const parent = path[path.length - 1];
      const isFieldName = parent === 'properties' || parent === 'schemas';
      walk(child, [...path, key], isFieldName ? key : name);
    }
  };
  walk(spec, [], '');
  return found;
}

/** 集めた enum を区分値と照合し、食い違いを返す。null（値がない）は照合から除く。 */
export function compareEnums(found: readonly FoundEnum[]): string[] {
  const errors: string[] = [];
  const used = new Set<string>();
  for (const { path, name, values } of found) {
    const definition = enumByName[name];
    if (!definition) {
      continue;
    }
    used.add(name);
    const actual = values.filter((value) => value !== null).map(String);
    const missing = definition.codes.filter((code) => !actual.includes(code));
    const extra = actual.filter((value) => !definition.codes.includes(value));
    if (missing.length > 0 || extra.length > 0) {
      const detail = [
        missing.length > 0 ? `OpenAPI に無い: ${missing.join(', ')}` : '',
        extra.length > 0 ? `区分値に無い: ${extra.join(', ')}` : '',
      ].filter(Boolean);
      errors.push(`${path}（${name}）: ${detail.join(' / ')}`);
    }
  }
  // 照合の対応表にあるのに、OpenAPI で見つからない区分値は、対応表か OpenAPI の誤りとみなす
  const definitions = new Set(Object.values(enumByName));
  for (const definition of definitions) {
    const names = Object.keys(enumByName).filter((key) => enumByName[key] === definition);
    if (!names.some((key) => used.has(key))) {
      errors.push(`OpenAPI に ${names.join('・')} の enum が見つかりません`);
    }
  }
  return errors;
}
