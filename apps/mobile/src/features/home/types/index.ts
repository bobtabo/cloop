/** ホームに表示する今日の天気。 */
export type Weather = {
  area: string;
  highCelsius: number;
  lowCelsius: number;
  condition: string;
  /** 服装のアドバイス */
  advice: string;
};
