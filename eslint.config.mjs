// モノレポ共通の ESLint 設定（Flat Config）、アプリごとの追加ルールはこのファイルにまとめる
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

import commentRules from './eslint/comment-rules.mjs';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/.expo/**',
      '**/out/**',
      '**/coverage/**',
      '**/next-env.d.ts',
      '**/expo-env.d.ts',
      'docs/**',
      'infra/**',
      // OpenAPI から生成したファイル（pnpm --filter @cloop/api generate）
      'packages/*/src/generated/**',
      // DBML から生成したモデル（pnpm --filter @cloop/backend db:schema）
      'apps/backend/src/infrastructure/model/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  // コメントの書き方（AGENTS.md の「コメントの書き方」）：行コメントの文末の句点・TSDoc の参照のタグ・説明の途中の空行・1 行 1 文
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    plugins: { cloop: commentRules },
    rules: {
      'cloop/no-line-comment-period': 'error',
      'cloop/tsdoc-style': 'error',
    },
  },
  // 大きさの上限（AGENTS.md の「大きさの上限」）：1 関数 100 ステップ・1 ファイル 1000 ステップ（空行・コメントを除く）
  // テストは対象外
  {
    files: ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'],
    rules: {
      'max-lines-per-function': ['error', { max: 100, skipBlankLines: true, skipComments: true }],
      'max-lines': ['error', { max: 1000, skipBlankLines: true, skipComments: true }],
    },
  },
  // ほかの機能は index.ts から読み込む（AGENTS.md の「Web・スマホ」）、機能の中のファイルを直接読み込まない
  {
    files: ['apps/frontend/{src,tests}/**/*.{ts,tsx}', 'apps/mobile/{src,tests}/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*/*'],
              message: 'ほかの機能は、その機能の index.ts（@/features/{機能}）から読み込んでください。',
            },
          ],
        },
      ],
    },
  },
  // Node.js で動くもの（バックエンド・スクリプト・設定ファイル）
  {
    files: ['apps/backend/**', '**/*.config.{js,mjs,ts}', '**/scripts/**'],
    languageOptions: { globals: globals.node },
  },
  // React（Web・スマホ）
  {
    files: ['apps/frontend/**/*.{ts,tsx}', 'apps/mobile/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    // React Compiler 向けのルール（render 中の ref の参照、effect 内の setState など）を含む推奨の設定
    rules: reactHooks.configs.recommended.rules,
  },
  // スマホの画像は require() で読み込む（React Native の流儀）
  {
    files: ['apps/mobile/**/*.{ts,tsx}'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['apps/frontend/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
  },
  prettier,
);
