import { useContext } from 'react';
import { ThemeContext, type ThemeContextValue } from '../context/themeContextValue';

const FALLBACK_THEME: ThemeContextValue = {
  theme: 'light',
  setTheme: () => {},
  toggleTheme: () => {},
};

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext) ?? FALLBACK_THEME;
}
