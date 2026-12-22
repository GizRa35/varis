import { Platform } from 'react-native';
/** Mühür: açık eflatun kâğıt, patlıcan moru mürekkep, kırmızı bal mumu, sarı zarf */
export const C = {
  bg: '#E9E4F0', bgLight: '#F3F0F7', feltLight: '#F3F0F7', ink: '#2A1B3D', ink2: '#5E5270', line: '#CFC6DC',
  wax: '#C8402F', waxDeep: '#9E2C20', waxInk: '#A93224', envelope: '#F2C85B', ok: '#2F6B4F', danger: '#A93224', white: '#FFFFFF',
};
export const F = { hand: 'YoungSerif_400Regular', body: 'Figtree_500Medium', bold: 'Figtree_700Bold', black: 'Figtree_800ExtraBold' };
export const shadow = (e = 1) =>
  Platform.select({ web: { boxShadow: `0 ${2 * e}px ${8 * e}px rgba(42,27,61,.14)` } as object, default: { shadowColor: '#2A1B3D', shadowOpacity: 0.14, shadowRadius: 4 * e, shadowOffset: { width: 0, height: 2 * e }, elevation: 2 * e } });
