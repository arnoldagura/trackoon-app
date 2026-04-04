import { useColorScheme } from 'react-native';
import { lightColors, darkColors, Colors } from './colors';
import { fontSize, fontWeight } from './typography';
import { spacing, radius } from './spacing';

export { lightColors, darkColors } from './colors';
export type { Colors } from './colors';
export { fontSize, fontWeight } from './typography';
export { spacing, radius } from './spacing';

export interface Theme {
  colors: Colors;
  fontSize: typeof fontSize;
  fontWeight: typeof fontWeight;
  spacing: typeof spacing;
  radius: typeof radius;
  dark: boolean;
}

export function useTheme(): Theme {
  const scheme = useColorScheme();
  const dark = scheme === 'dark';
  return {
    colors: dark ? darkColors : lightColors,
    fontSize,
    fontWeight,
    spacing,
    radius,
    dark,
  };
}
