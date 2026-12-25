// モノレポ共通の ESLint 設定（Flat Config）。アプリごとの追加ルールはこのファイルにまとめる。
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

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
  // Node.js で動くもの（バックエンド・スクリプト・設定ファイル）
  {
    files: ['apps/backend/**', '**/*.config.{js,mjs,ts}', '**/scripts/**'],
    languageOptions: { globals: globals.node },
  },
  // React（Web・スマホ）
  {
    files: ['apps/frontend/**/*.{ts,tsx}', 'apps/mobile/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    // React Compiler 向けの新しいルールは、モックの Hooks を API につなぐ Issue で書き直すときに有効にする
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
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
