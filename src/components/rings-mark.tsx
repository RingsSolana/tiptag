import Svg, { Circle } from 'react-native-svg'

import { colors } from '@/components/theme'

export function RingsMark({ width = 22 }: { width?: number }) {
  return (
    <Svg fill="none" height={Math.round((width * 14) / 26)} strokeWidth={1.5} viewBox="0 0 26 14" width={width}>
      <Circle cx={8.5} cy={7} r={5.5} stroke={colors.text} />
      <Circle cx={17.5} cy={7} r={5.5} stroke={colors.muted} />
    </Svg>
  )
}
