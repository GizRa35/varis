import { Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { C, F } from './theme';

/** Bal mumu mühür: kenarı düzensiz. Etrafındaki halka kalan süreyi gösterir. */
const WAX = 'M100 21c13-6 25 3 35 8s24 5 30 17 0 22 6 33 13 21 8 34-17 17-22 28-9 25-22 30-23-4-35-3-25 11-38 6-15-19-25-28-23-15-24-29 10-22 12-34 0-27 11-36 23-5 34-10 18-10 30-16z';
export function Seal({ size = 220, progress = 1, big, small, muted }: { size?: number; progress?: number; big?: string; small?: string; muted?: boolean }) {
  const R = 95, len = 2 * Math.PI * R;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel={big ? `${big} ${small ?? ''}` : undefined}>
      <Svg width={size} height={size} viewBox="0 0 200 200" style={{ position: 'absolute' }}>
        <Circle cx={100} cy={100} r={R} stroke={C.line} strokeWidth={5} fill="none" />
        {!muted && <Circle cx={100} cy={100} r={R} stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={`${len * Math.max(0.001, Math.min(1, progress))} ${len}`} transform="rotate(-90 100 100)" />}
        <G transform="translate(12 12) scale(.88)">
          <Path d={WAX} fill={muted ? '#A79BB8' : C.waxDeep} transform="translate(0 4)" />
          <Path d={WAX} fill={muted ? '#B9AFC7' : C.wax} />
          <Circle cx={101} cy={101} r={56} fill={muted ? '#A79BB8' : '#B73828'} />
          <Circle cx={101} cy={101} r={56} stroke={muted ? '#C9C0D5' : '#DB5A48'} strokeWidth={2.5} fill="none" />
          {!big && <Path d="M101 74a15 15 0 0 0-8 27.700L88 128h26l-5-26.300A15 15 0 0 0 101 74z" fill={muted ? '#E9E4F0' : '#F8DCD6'} />}
        </G>
      </Svg>
      {big ? (
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: F.hand, fontSize: size * 0.23, lineHeight: size * 0.26, color: '#fff' }} allowFontScaling={false}>{big}</Text>
          <Text style={{ fontFamily: F.bold, fontSize: Math.max(12, size * 0.062), color: '#fff' }} allowFontScaling={false}>{small}</Text>
        </View>
      ) : null}
    </View>
  );
}
