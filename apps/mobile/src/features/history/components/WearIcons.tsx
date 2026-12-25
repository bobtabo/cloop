import { Icon, type IconName } from '@/shared/components';
import { colors } from '@/shared/theme';

import type { WearFeeling, WeatherCondition } from '../types';

const weatherIcons: Record<WeatherCondition, { icon: IconName; color: string; fill?: string }> = {
  晴れ: { icon: 'sun', color: colors.sunStroke },
  くもり: { icon: 'cloud', color: colors.cloud },
  雨: { icon: 'rain', color: colors.rain },
  雪: { icon: 'snow', color: colors.snow },
};

/** 天候のアイコン（読み上げは隣の文字で行う） */
export function WeatherIcon({ condition, size = 22 }: { condition: WeatherCondition; size?: number }) {
  const { icon, color, fill } = weatherIcons[condition];
  return <Icon name={icon} size={size} color={color} fill={fill} />;
}

/** 体感評価の表情。ちょうど良かったは笑顔、少し暑い／寒いは普通、暑い／寒いは困り顔 */
export function FeelingIcon({ feeling, size = 22 }: { feeling: WearFeeling; size?: number }) {
  if (feeling === 'ちょうど良かった') return <Icon name="smile" size={size} color={colors.feelingGood} />;
  if (feeling === '少し暑かった' || feeling === '少し寒かった')
    return <Icon name="neutral" size={size} color={colors.textMuted} />;
  return <Icon name="frown" size={size} color={colors.feelingBad} />;
}
