/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react-native';

import { WeatherSummary } from '../../../../src/features/home/components/WeatherSummary';

describe('WeatherSummary', () => {
  it('天気は区分値の表示名で出し、読み上げる', async () => {
    await render(
      <WeatherSummary weather={{ area: '東京', highCelsius: 18, lowCelsius: 9, condition: 'sunny', advice: '' }} />,
    );
    expect(screen.getByText('晴れ')).toBeOnTheScreen();
    expect(screen.getByLabelText('東京の天気 最高18度 最低9度 晴れ')).toBeOnTheScreen();
    expect(screen.queryByText('sunny')).not.toBeOnTheScreen();
  });
});
