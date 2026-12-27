// DBML（@dbml/core）から Drizzle ORM の MySQL スキーマ（mysql-core）を生成するスクリプト。
// 使い方: node scripts/dbml-to-drizzle.mjs <input.dbml> <output-dir>
// 例: node scripts/dbml-to-drizzle.mjs ../../docs/database/schema.dbml src/infrastructure/model
// 1 テーブルを 1 ファイル（テーブル名のケバブケース。例: item_images → item-images.ts）に出力し、
// index.ts で全テーブルを再エクスポートする（Drizzle Kit・drizzle() にはまとめて渡す）。
// 依存: @dbml/core（apps/backend の devDependencies に追加する）
import fs from 'node:fs';
import path from 'node:path';
import { Parser } from '@dbml/core';

const [, , input, output] = process.argv;
if (!input || !output) {
  console.error('usage: node dbml-to-drizzle.mjs <input.dbml> <output-dir>');
  process.exit(2);
}

let model;
try {
  model = new Parser().parse(fs.readFileSync(input, 'utf8'), 'dbmlv2').normalize();
} catch (e) {
  // DBML の構文エラー: 行・列とメッセージを出して終了する
  for (const d of e.diags ?? [e]) {
    const at = d.location ? `${input}:${d.location.start.line}:${d.location.start.column}: ` : '';
    console.error(`${at}${d.message}`);
  }
  process.exit(1);
}
const tables = Object.values(model.tables);
const fields = model.fields;
const enums = model.enums;
const errors = [];
// 生成するファイルの先頭のファイルコメント（手で書くファイルと同じ）
const FILE_HEADER = [
  '/**',
  ' * This is a program developed by BobTabo.',
  ' *',
  ' * Copyright (c) 2026 BobTabo. All Rights Reserved.',
  ' */',
  '',
].join('\n');

// import はテーブル（ファイル）ごとに集める（列の型を組み立てるたびに足す）
let imports;
let localImports;
let usesSql;

const camel = (s) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
const kebab = (s) => s.replace(/_/g, '-');
const str = (s) => JSON.stringify(s);
const doc = (note, indent) => (note ? `${indent}/** ${note.replace(/\*\//g, '*\\/').replace(/\n/g, ' ')} */\n` : '');

// DBML の型 → mysql-core のビルダー
function columnBuilder(field, tableName) {
  const name = str(field.name);
  if (field.enumId) {
    const e = enums[field.enumId];
    const values = e.valueIds.map((id) => model.enumValues[id].name);
    imports.add('mysqlEnum');
    return `mysqlEnum(${name}, ${JSON.stringify(values)})`;
  }
  const raw = field.type.type_name.toLowerCase();
  const m = raw.match(/^([a-z ]+?)\s*(?:\(([^)]*)\))?\s*(unsigned)?$/);
  if (!m) {
    errors.push(`${tableName}.${field.name}: 型 '${raw}' を解釈できません`);
    return null;
  }
  const [, base, argText, unsigned] = m;
  const args = argText ? argText.split(',').map((a) => Number(a.trim())) : [];
  const opt = (o) => {
    const entries = Object.entries(o).filter(([, v]) => v !== undefined);
    return entries.length ? `, { ${entries.map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ')} }` : '';
  };
  const u = unsigned ? true : undefined;
  const use = (fn, o = {}) => {
    imports.add(fn);
    return `${fn}(${name}${opt(o)})`;
  };
  if (u && ['decimal', 'float', 'double'].includes(base.trim())) {
    errors.push(`${tableName}.${field.name}: ${base.trim()} の unsigned は MySQL 8.0.17 以降で非推奨のため未対応です`);
    return null;
  }
  switch (base.trim()) {
    case 'bigint':
      return use('bigint', { mode: 'number', unsigned: u });
    case 'int':
    case 'integer':
      return use('int', { unsigned: u });
    case 'smallint':
      return use('smallint', { unsigned: u });
    case 'tinyint':
      return use('tinyint', { unsigned: u });
    case 'mediumint':
      return use('mediumint', { unsigned: u });
    case 'boolean':
    case 'bool':
      return use('boolean');
    case 'varchar':
      if (!args[0]) {
        errors.push(`${tableName}.${field.name}: varchar に長さがありません`);
        return null;
      }
      return use('varchar', { length: args[0] });
    case 'char':
      return use('char', { length: args[0] });
    case 'text':
      return use('text');
    case 'mediumtext':
      return use('mediumtext');
    case 'longtext':
      return use('longtext');
    case 'decimal':
      return use('decimal', { precision: args[0], scale: args[1] });
    case 'float':
      return use('float');
    case 'double':
      return use('double');
    case 'date':
      return use('date', { mode: 'string' });
    // 日時は日本時間で保存する（#20）。Drizzle の datetime は UTC とみなすため、日本時間で変換する型（model/types.ts）を使う
    case 'datetime':
      localImports.add('jstDatetime');
      return `jstDatetime(${name}${opt({ fsp: args[0] })})`;
    case 'timestamp':
      localImports.add('jstTimestamp');
      return `jstTimestamp(${name}${opt({ fsp: args[0] })})`;
    case 'time':
      return use('time', { fsp: args[0] });
    case 'json':
      return use('json');
    default:
      errors.push(`${tableName}.${field.name}: 型 '${raw}' は未対応です`);
      return null;
  }
}

function defaultValue(field) {
  const d = field.dbdefault;
  if (!d) return '';
  if (d.type === 'expression') {
    usesSql = true;
    return `.default(sql\`(${d.value})\`)`;
  }
  if (d.type === 'boolean') return `.default(${d.value === true || d.value === 'true'})`;
  if (d.type === 'number') {
    // decimal は文字列として扱う（mysql-core の decimal の値は string）
    return /^decimal/i.test(field.type.type_name) ? `.default(${str(String(d.value))})` : `.default(${d.value})`;
  }
  return `.default(${str(d.value)})`;
}

// 列の組み合わせが一意か（単一列の pk / unique、または同じ列の pk / unique インデックス）
function isUnique(endpoint) {
  const table = tables.find((t) => t.name === endpoint.tableName);
  const names = [...endpoint.fieldNames].sort().join(',');
  if (endpoint.fieldNames.length === 1) {
    const f = table.fieldIds.map((id) => fields[id]).find((x) => x.name === endpoint.fieldNames[0]);
    if (f && (f.pk || f.unique)) return true;
  }
  return table.indexIds.some((id) => {
    const idx = model.indexes[id];
    const cols = idx.columnIds
      .map((cid) => model.indexColumns[cid].value)
      .sort()
      .join(',');
    return (idx.pk || idx.unique) && cols === names;
  });
}

// 名前: 英小文字・数字・_ のみ。camelCase にしたときの重複も検出する
const NAME = /^[a-z][a-z0-9_]*$/;
const tableVars = new Map();
for (const table of tables) {
  if (!NAME.test(table.name)) errors.push(`${table.name}: テーブル名は英小文字・数字・_ で記述してください`);
  const v = camel(table.name);
  if (tableVars.has(v)) errors.push(`${table.name}: ${tableVars.get(v)} と同じ変数名（${v}）になります`);
  tableVars.set(v, table.name);
  const props = new Map();
  for (const id of table.fieldIds) {
    const f = fields[id];
    if (!NAME.test(f.name)) errors.push(`${table.name}.${f.name}: 列名は英小文字・数字・_ で記述してください`);
    const p = camel(f.name);
    if (props.has(p)) errors.push(`${table.name}.${f.name}: ${props.get(p)} と同じプロパティ名（${p}）になります`);
    props.set(p, f.name);
  }
}

// 外部キー: テーブルごとにまとめる（名前・参照動作を DBML のまま保持する）
const fksByTable = new Map();
for (const ref of Object.values(model.refs)) {
  const [a, b] = ref.endpointIds.map((id) => model.endpoints[id]);
  if (a.relation === '*' && b.relation === '*') {
    errors.push(`Ref${ref.name ? ` ${ref.name}` : ''}: 多対多（<>）は未対応です。中間テーブルで表してください`);
    continue;
  }
  // 子（外部キーを持つ側）= relation が '*' の側。1 対 1（-）は @dbml/core の SQL 出力に合わせて右辺を子とする
  const [child, parent] = a.relation === '*' ? [a, b] : [b, a];
  if (a.relation === '1' && b.relation === '1' && !isUnique(child)) {
    errors.push(
      `Ref${ref.name ? ` ${ref.name}` : ''}: 1 対 1（-）の ${child.tableName}(${child.fieldNames.join(', ')}) に pk / unique がありません`,
    );
  }
  const list = fksByTable.get(child.tableName) ?? [];
  list.push({ name: ref.name, child, parent, onDelete: ref.onDelete, onUpdate: ref.onUpdate });
  fksByTable.set(child.tableName, list);
}

const files = [];
for (const table of tables) {
  imports = new Set(['mysqlTable']);
  localImports = new Set();
  usesSql = false;
  const parents = new Set();
  const v = camel(table.name);
  const cols = [];
  for (const id of table.fieldIds) {
    const f = fields[id];
    let b = columnBuilder(f, table.name);
    if (!b) continue;
    if (f.not_null || f.pk) b += '.notNull()';
    if (f.increment) b += '.autoincrement()';
    if (f.pk) b += '.primaryKey()';
    if (f.unique) b += '.unique()';
    b += defaultValue(f);
    cols.push(`${doc(f.note, '  ')}  ${camel(f.name)}: ${b},`);
  }
  const extras = [];
  if (table.checkIds.length || table.fieldIds.some((id) => fields[id].checkIds.length)) {
    errors.push(`${table.name}: CHECK 制約は未対応です`);
  }
  for (const id of table.indexIds) {
    const idx = model.indexes[id];
    const cs = idx.columnIds.map((cid) => model.indexColumns[cid]);
    if (cs.some((c) => c.type !== 'column')) {
      errors.push(`${table.name}: 式インデックスは未対応です`);
      continue;
    }
    const on = cs.map((c) => `t.${camel(c.value)}`).join(', ');
    if (idx.pk) {
      imports.add('primaryKey');
      extras.push(`primaryKey({ ${idx.name ? `name: ${str(idx.name)}, ` : ''}columns: [${on}] })`);
    } else {
      if (!idx.name)
        errors.push(`${table.name}: インデックス (${cs.map((c) => c.value).join(', ')}) に name がありません`);
      const fn = idx.unique ? 'uniqueIndex' : 'index';
      imports.add(fn);
      extras.push(`${fn}(${str(idx.name ?? '')}).on(${on})`);
    }
  }
  for (const fk of fksByTable.get(table.name) ?? []) {
    imports.add('foreignKey');
    const p = camel(fk.parent.tableName);
    if (fk.parent.tableName !== table.name) parents.add(fk.parent.tableName);
    let s = `foreignKey({ ${fk.name ? `name: ${str(fk.name)}, ` : ''}columns: [${fk.child.fieldNames.map((n) => `t.${camel(n)}`).join(', ')}], foreignColumns: [${fk.parent.fieldNames.map((n) => `${p}.${camel(n)}`).join(', ')}] })`;
    if (fk.onDelete) s += `.onDelete(${str(fk.onDelete)})`;
    if (fk.onUpdate) s += `.onUpdate(${str(fk.onUpdate)})`;
    extras.push(s);
  }
  const tail = extras.length ? `, (t) => [\n${extras.map((e) => `  ${e},`).join('\n')}\n]` : '';
  const header = [
    FILE_HEADER,
    `// このファイルは ${path.basename(input)} から生成しています。直接編集しないでください。`,
    usesSql ? `import { sql } from 'drizzle-orm';` : null,
    `import { ${[...imports].sort().join(', ')} } from 'drizzle-orm/mysql-core';`,
    localImports.size || parents.size ? '' : null,
    ...[...parents].sort().map((name) => `import { ${camel(name)} } from './${kebab(name)}';`),
    localImports.size ? `import { ${[...localImports].sort().join(', ')} } from './types';` : null,
  ]
    .filter((line) => line !== null)
    .join('\n');
  files.push({
    name: kebab(table.name),
    content: `${header}\n\n${doc(table.note, '')}export const ${v} = mysqlTable(${str(table.name)}, {\n${cols.join('\n')}\n}${tail});\n`,
  });
}

if (errors.length) {
  for (const e of errors) console.error(e);
  process.exit(1);
}

fs.mkdirSync(output, { recursive: true });
for (const file of files) {
  fs.writeFileSync(path.join(output, `${file.name}.ts`), file.content);
  console.log(path.join(output, `${file.name}.ts`));
}
const index = [
  FILE_HEADER,
  `// このファイルは ${path.basename(input)} から生成しています。直接編集しないでください。`,
  ...files.map((file) => `export * from './${file.name}';`),
].join('\n');
fs.writeFileSync(path.join(output, 'index.ts'), `${index}\n`);
console.log(path.join(output, 'index.ts'));
