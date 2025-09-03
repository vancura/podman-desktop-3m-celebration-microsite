export type Theme = 'light' | 'dark' | 'system';

export interface ThemeColors {
    primary: number;
    secondary: number;
    background: number;
    surface: number;
    text: number;
    accent: number;
    success: number;
    warning: number;
    error: number;
}

export interface ThemeConfig {
    theme: Theme;
    colors: ThemeColors;
    animations: {
        duration: number;
        easing: string;
    };
    sprites: {
        variant: 'light' | 'dark';
    };
}

export const lightTheme: ThemeColors = {
    primary: 0x0066cc,
    secondary: 0x6b7280,
    background: 0xffffff,
    surface: 0xf8fafc,
    text: 0x1f2937,
    accent: 0x3b82f6,
    success: 0x10b981,
    warning: 0xf59e0b,
    error: 0xef4444,
};

export const darkTheme: ThemeColors = {
    primary: 0x3b82f6,
    secondary: 0x9ca3af,
    background: 0x111827,
    surface: 0x1f2937,
    text: 0xf9fafb,
    accent: 0x60a5fa,
    success: 0x34d399,
    warning: 0xfbbf24,
    error: 0xf87171,
};

export const getThemeColors = (theme: Theme): ThemeColors => {
    let themeColors: ThemeColors;

    if (theme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

        themeColors = prefersDark ? darkTheme : lightTheme;
    } else {
        themeColors = theme === 'dark' ? darkTheme : lightTheme;
    }

    return themeColors;
};

export const getThemeConfig = (theme: Theme): ThemeConfig => {
    const colors = getThemeColors(theme);
    const isDark =
        theme === 'dark' ||
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    return {
        theme,
        colors,
        animations: {
            duration: 300,
            easing: 'ease-in-out',
        },
        sprites: {
            variant: isDark ? 'dark' : 'light',
        },
    };
};
