import { Container, Graphics, Text, TextStyle } from 'pixi.js';

import { logger } from '../utils/logger';
import { themeManager } from '../utils/theme';

import type { Theme, ThemeConfig } from '../types/theme';

interface ThemeButton {
    container: Container;
    background: Graphics;
    text: Text;
    theme: Theme;
    isSelected: boolean;
}

export class ThemeToggle extends Container {
    private background!: Graphics;
    private buttons: ThemeButton[] = [];
    private themeConfig: ThemeConfig;
    private readonly buttonWidth = 60;
    private readonly buttonHeight = 30;
    private readonly spacing = 5;

    constructor(themeConfig: ThemeConfig) {
        super();

        this.themeConfig = themeConfig;
        this.createUI();
        this.updateSelection();

        // Position in top-right corner
        this.position.set(10, 10);
        this.alpha = 0.9;

        logger.debug('ThemeToggle created');
    }

    private createUI(): void {
        const totalWidth = this.buttonWidth * 3 + this.spacing * 2;
        const totalHeight = this.buttonHeight;

        // Create background panel with rounded corners
        this.background = new Graphics();
        this.background
            .roundRect(-5, -5, totalWidth + 10, totalHeight + 10, 8)
            .fill({ color: this.themeConfig.colors.surface, alpha: 0.9 })
            .stroke({ width: 2, color: this.themeConfig.colors.primary, alpha: 0.5 });
        this.addChild(this.background);

        // Create theme buttons
        const themeConfigs: Array<{ theme: Theme; label: string }> = [
            { theme: 'light', label: '☀️' },
            { theme: 'dark', label: '🌙' },
            { theme: 'system', label: '⚙️' },
        ];

        themeConfigs.forEach((config, index) => {
            const button = this.createButton(config.theme, config.label, index);
            this.buttons.push(button);
            this.addChild(button.container);
        });
    }

    private createButton(theme: Theme, label: string, index: number): ThemeButton {
        const container = new Container();
        const x = index * (this.buttonWidth + this.spacing);

        container.position.set(x, 0);
        container.eventMode = 'static';
        container.cursor = 'pointer';

        // Button background with rounded corners
        const background = new Graphics();
        background
            .roundRect(0, 0, this.buttonWidth, this.buttonHeight, 6)
            .fill(this.themeConfig.colors.background)
            .stroke({ width: 1, color: this.themeConfig.colors.primary, alpha: 0.5 });
        container.addChild(background);

        // Button text
        const textStyle = new TextStyle({
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: 16,
            fill: this.themeConfig.colors.text,
            align: 'center',
        });

        const text = new Text({
            text: label,
            style: textStyle,
        });

        // Center text in button
        text.anchor.set(0.5);
        text.position.set(this.buttonWidth / 2, this.buttonHeight / 2);
        container.addChild(text);

        // Event handlers
        container.on('pointerdown', () => this.onButtonClick(theme));
        container.on('pointerover', () => this.onButtonHover(background, true));
        container.on('pointerout', () => this.onButtonHover(background, false));

        // Accessibility
        container.accessibleTitle = `Switch to ${theme} theme`;
        container.accessibleHint = `Activate to change theme to ${theme} mode`;

        return {
            container,
            background,
            text,
            theme,
            isSelected: false,
        };
    }

    private onButtonClick(theme: Theme): void {
        logger.info('Theme button clicked', { theme });
        themeManager.setTheme(theme);
        this.updateSelection();
    }

    private onButtonHover(background: Graphics, isHover: boolean): void {
        background.clear();

        const fillColor = isHover
            ? this.themeConfig.colors.primary
            : this.themeConfig.colors.background;
        const fillAlpha = isHover ? 0.1 : 1;

        background
            .roundRect(0, 0, this.buttonWidth, this.buttonHeight, 6)
            .fill({ color: fillColor, alpha: fillAlpha })
            .stroke({ width: 1, color: this.themeConfig.colors.primary, alpha: 0.5 });
    }

    private updateSelection(): void {
        const currentTheme = themeManager.getCurrentTheme();

        this.buttons.forEach(button => {
            button.isSelected = button.theme === currentTheme;

            // Update visual state
            button.background.clear();

            if (button.isSelected) {
                button.background
                    .roundRect(0, 0, this.buttonWidth, this.buttonHeight, 6)
                    .fill({ color: this.themeConfig.colors.primary, alpha: 0.2 })
                    .stroke({ width: 2, color: this.themeConfig.colors.primary });
            } else {
                button.background
                    .roundRect(0, 0, this.buttonWidth, this.buttonHeight, 6)
                    .fill(this.themeConfig.colors.background)
                    .stroke({ width: 1, color: this.themeConfig.colors.primary, alpha: 0.5 });
            }
        });
    }

    updateTheme(themeConfig: ThemeConfig): void {
        this.themeConfig = themeConfig;

        // Update main background
        this.background.clear();
        const totalWidth = this.buttonWidth * 3 + this.spacing * 2 + 10;
        const totalHeight = this.buttonHeight + 10;
        this.background
            .roundRect(-5, -5, totalWidth, totalHeight, 8)
            .fill({ color: this.themeConfig.colors.surface, alpha: 0.9 })
            .stroke({ width: 2, color: this.themeConfig.colors.primary, alpha: 0.5 });

        // Update button styles
        this.buttons.forEach(button => {
            if (button.text.style instanceof TextStyle) {
                button.text.style.fill = this.themeConfig.colors.text;
            }
        });

        // Update selection state
        this.updateSelection();
    }

    setPosition(x: number, y: number): void {
        this.position.set(x, y);
    }

    // Position in corner based on canvas size
    positionInCorner(
        canvasWidth: number,
        canvasHeight: number,
        corner: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' = 'top-right'
    ): void {
        const margin = 20;
        const totalWidth = this.buttonWidth * 3 + this.spacing * 2 + 10;
        const totalHeight = this.buttonHeight + 10;

        switch (corner) {
            case 'top-left':
                this.position.set(margin, margin);
                break;
            case 'top-right':
                this.position.set(canvasWidth - totalWidth - margin, margin);
                break;
            case 'bottom-left':
                this.position.set(margin, canvasHeight - totalHeight - margin);
                break;
            case 'bottom-right':
                this.position.set(
                    canvasWidth - totalWidth - margin,
                    canvasHeight - totalHeight - margin
                );
                break;
        }
    }

    destroy(): void {
        this.buttons.forEach(button => {
            button.container.removeAllListeners();
        });

        super.destroy();
        logger.debug('ThemeToggle destroyed');
    }
}
