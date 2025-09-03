import { getThemeConfig } from '../types/theme';

import { logger } from './logger';

import type { Theme, ThemeConfig } from '../types/theme';

export class ThemeManager {
    private currentTheme: Theme = 'system';
    private themeConfig: ThemeConfig;
    private listeners: Set<(config: ThemeConfig) => void> = new Set();
    private mediaQuery: MediaQueryList;

    constructor() {
        this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        this.currentTheme = this.loadStoredTheme();
        this.themeConfig = getThemeConfig(this.currentTheme);

        this.initializeThemeDetection();
        logger.info('ThemeManager initialized', { theme: this.currentTheme });
    }

    private loadStoredTheme(): Theme {
        // Only use localStorage if GDPR allows (no cookie banner needed)
        // For EU users, we'll detect based on user agent and skip storage
        const isEUUser = this.isEUUser();

        if (!isEUUser) {
            try {
                const stored = localStorage.getItem('podman-theme-preference');
                if (stored && ['light', 'dark', 'system'].includes(stored)) {
                    return stored as Theme;
                }
            } catch (error) {
                logger.warn('Could not access localStorage for theme preference', error);
            }
        }

        return 'system';
    }

    private isEUUser(): boolean {
        // Simple EU detection - in production, you'd want more sophisticated detection
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const euTimezones = ['Europe/', 'Atlantic/Azores', 'Atlantic/Madeira', 'Atlantic/Canary'];

        return euTimezones.some(tz => timezone.startsWith(tz));
    }

    private storeTheme(theme: Theme): void {
        if (!this.isEUUser()) {
            try {
                localStorage.setItem('podman-theme-preference', theme);
            } catch (error) {
                logger.warn('Could not store theme preference', error);
            }
        }
    }

    private initializeThemeDetection(): void {
        // Listen for system theme changes
        this.mediaQuery.addEventListener('change', () => {
            if (this.currentTheme === 'system') {
                this.updateThemeConfig();
            }
        });

        // Listen for manual theme changes from other tabs
        window.addEventListener('storage', event => {
            if (event.key === 'podman-theme-preference' && event.newValue) {
                const newTheme = event.newValue as Theme;
                if (['light', 'dark', 'system'].includes(newTheme)) {
                    this.setTheme(newTheme, false); // Don't store again
                }
            }
        });
    }

    private updateThemeConfig(): void {
        this.themeConfig = getThemeConfig(this.currentTheme);
        this.notifyListeners();
        logger.debug('Theme config updated', this.themeConfig);
    }

    private notifyListeners(): void {
        this.listeners.forEach(listener => {
            try {
                listener(this.themeConfig);
            } catch (error) {
                logger.error('Error in theme listener', error);
            }
        });
    }

    setTheme(theme: Theme, store: boolean = true): void {
        if (this.currentTheme === theme) return;

        logger.info('Theme changed', { from: this.currentTheme, to: theme });

        this.currentTheme = theme;
        this.updateThemeConfig();

        if (store) {
            this.storeTheme(theme);
        }
    }

    getCurrentTheme(): Theme {
        return this.currentTheme;
    }

    getThemeConfig(): ThemeConfig {
        return { ...this.themeConfig };
    }

    getEffectiveTheme(): 'light' | 'dark' {
        if (this.currentTheme === 'system') {
            return this.mediaQuery.matches ? 'dark' : 'light';
        }
        return this.currentTheme;
    }

    subscribe(listener: (config: ThemeConfig) => void): () => void {
        this.listeners.add(listener);

        // Immediately call with current config
        listener(this.themeConfig);

        // Return unsubscribe function
        return () => {
            this.listeners.delete(listener);
        };
    }

    destroy(): void {
        this.listeners.clear();
        this.mediaQuery.removeEventListener('change', () => {});
        window.removeEventListener('storage', () => {});
    }
}

// Global theme manager instance
export const themeManager = new ThemeManager();
