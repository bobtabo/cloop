import { Icon, type IconName } from '@/shared/components';
import { colors } from '@/shared/theme';

import type { WearFeeling, WeatherCondition } from '../types';

const weatherIcons: Record<WeatherCondition, { icon: IconName; color: string; fill?: string }> = {
  sunny: { icon: 'sun', color: colors.sunStroke },
  cloudy: { icon: 'cloud', color: colors.cloud },
  rainy: { icon: 'rain', color: colors.rain },
  snowy: { icon: 'snow', color: colors.snow },
};

/** 天候のアイコン（読み上げは隣の文字で行う） */
export function WeatherIcon({ condition, size = 22 }: { condition: WeatherCondition; size?: number }) {
  const { icon, color, fill } = weatherIcons[condition];
  return <Icon name={icon} size={size} color={color} fill={fill} />;
}

/** 体感評価の表情。ちょうど良かったは笑顔、少し暑い／寒いは普通、暑い／寒いは困り顔 */
export function FeelingIcon({ feeling, size = 22 }: { feeling: WearFeeling; size?: number }) {
  if (feeling === 'comfortable') return <Icon name="smile" size={size} color={colors.feelingGood} />;
  if (feeling === 'slightly_hot' || feeling === 'slightly_cold')
    return <Icon name="neutral" size={size} color={colors.textMuted} />;
  return <Icon name="frown" size={size} color={colors.feelingBad} />;
}
