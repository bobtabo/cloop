/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { render, screen } from '@testing-library/react-native';

import type { WearRecord } from '../../../../src/features/history/types';
import { WearRecordCard } from '../../../../src/features/history/components/WearRecordCard';

const record = (overrides: Partial<WearRecord> = {}): WearRecord => ({
  id: 'wear-1',
  date: '2026-12-20',
  items: [],
  area: 'tokyo',
  weather: { condition: 'cloudy', highCelsius: 12, lowCelsius: 4 },
  feeling: 'slightly_cold',
  ...overrides,
});

describe('WearRecordCard', () => {
  it('体感評価と天気を、区分値の表示名で出して読み上げる', async () => {
    await render(<WearRecordCard record={record()} onPress={() => undefined} />);
    expect(screen.getByText('少し寒かった')).toBeOnTheScreen();
    expect(screen.queryByText('slightly_cold')).not.toBeOnTheScreen();
    expect(screen.getByRole('button')).toHaveAccessibleName(/くもり、最高12度、最低4度。少し寒かった/);
  });

  it('評価の無い履歴は「評価なし」と出す', async () => {
    await render(<WearRecordCard record={record({ feeling: undefined })} onPress={() => undefined} />);
    expect(screen.getByText('評価なし')).toBeOnTheScreen();
  });
});
