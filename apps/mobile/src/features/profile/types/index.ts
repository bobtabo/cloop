export const regions = ['東京都', '神奈川県', '大阪府', '北海道', '福岡県'] as const;
export type Region = (typeof regions)[number];

export const temperatureTendencies = ['暑がり', '普通', '寒がり'] as const;
export type TemperatureTendency = (typeof temperatureTendencies)[number];

export const lifestyles = ['デスクワーク中心', '外出が多い', '在宅中心'] as const;
export type Lifestyle = (typeof lifestyles)[number];

export const stylePreferences = ['シンプル', 'きれいめ', 'カジュアル'] as const;
export type StylePreference = (typeof stylePreferences)[number];

/** コーディネート提案に使う利用設定。 */
export type UserSettings = {
  region: Region;
  temperatureTendency: TemperatureTendency;
  lifestyle: Lifestyle;
  stylePreference: StylePreference;
};
