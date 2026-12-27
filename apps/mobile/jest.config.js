// スマホアプリの単体テスト（#52）。Expo で動く jest-expo と Testing Library で、部品と Hooks を確かめる
/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/tests/setup.ts'],
  testMatch: ['<rootDir>/tests/**/*.test.{ts,tsx}'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  // React Native・Expo のパッケージは変換が必要なため、変換の対象から外さない（pnpm の .pnpm の下も含める）
  transformIgnorePatterns: [
    'node_modules/(?!(?:\\.pnpm/)?(?:(?:jest-)?react-native|@react-native(?:-community)?|expo(?:nent)?|@expo(?:nent)?|@expo-google-fonts|expo-router|react-native-svg|@cloop))',
  ],
  clearMocks: true,
  // CI では初回の変換・読み込み（API の型の検証など）に時間がかかり、各ファイルの最初のテストが既定の 5 秒を超えることがある
  testTimeout: 15000,
};
