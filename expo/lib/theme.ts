import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f4f3f8",
    foreground: "#17141f",
    card: "#ffffff",
    cardForeground: "#17141f",
    primary: "#4b2e9e",
    primaryForeground: "#ffffff",
    secondary: "#e9e7f0",
    secondaryForeground: "#17141f",
    muted: "#e9e7f0",
    mutedForeground: "#5e5a6b",
    destructive: "#be1e2d",
    destructiveForeground: "#ffffff",
    border: "#e2e0ea",
    input: "#eceaf2",
    success: "#167a48",
    warning: "#a05c00",
  },
  dark: {
    background: "#0e0c14",
    foreground: "#f4f2fa",
    card: "#1a1724",
    cardForeground: "#f4f2fa",
    primary: "#a996ff",
    primaryForeground: "#150f2e",
    secondary: "#262233",
    secondaryForeground: "#f4f2fa",
    muted: "#262233",
    mutedForeground: "#a29db3",
    destructive: "#ff6b60",
    destructiveForeground: "#1a0503",
    border: "#2e2a3c",
    input: "#262233",
    success: "#5ed394",
    warning: "#f5b654",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
