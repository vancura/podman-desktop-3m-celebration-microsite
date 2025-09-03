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
    private static readonly CONFIG = {
        // Layout constants.
        BUTTON_WIDTH: 60,
        BUTTON_HEIGHT: 30,
        BUTTON_SPACING: 5,
        THEME_COUNT: 3,
        CORNER_MARGIN: 20,

        // Visual constants.
        CONTAINER_PADDING: 5,
        CONTAINER_EXTRA_PADDING: 10, // Used for total width/height calculations
        CONTAINER_ALPHA: 0.9,
        INITIAL_POSITION_X: 10,
        INITIAL_POSITION_Y: 10,

        // Border radius constants.
        CONTAINER_BORDER_RADIUS: 8,
        BUTTON_BORDER_RADIUS: 6,

        // Stroke and fill constants.
        NORMAL_STROKE_WIDTH: 1,
        SELECTED_STROKE_WIDTH: 2,
        CONTAINER_STROKE_WIDTH: 2,
        STROKE_ALPHA: 0.5,
        HOVER_ALPHA: 0.1,
        SELECTED_ALPHA: 0.2,
        NORMAL_ALPHA: 1,

        // Typography constants.
        FONT_FAMILY: 'system-ui, -apple-system, sans-serif',
        FONT_SIZE: 16,
        TEXT_ANCHOR: 0.5,
    };

    // Theme configurations.
    private static readonly themeConfigs: Array<{ theme: Theme; label: string }> = [
        { theme: 'light', label: 'L' },
        { theme: 'dark', label: 'D' },
        { theme: 'system', label: 'A' },
    ];

    private background!: Graphics;
    private buttons: ThemeButton[] = [];
    private themeConfig: ThemeConfig;

    private readonly buttonWidth = ThemeToggle.CONFIG.BUTTON_WIDTH;
    private readonly buttonHeight = ThemeToggle.CONFIG.BUTTON_HEIGHT;
    private readonly spacing = ThemeToggle.CONFIG.BUTTON_SPACING;

    constructor(themeConfig: ThemeConfig) {
        super();

        this.themeConfig = themeConfig;

        this.createUI();
        this.updateSelection();

        this.position.set(
            ThemeToggle.CONFIG.INITIAL_POSITION_X,
            ThemeToggle.CONFIG.INITIAL_POSITION_Y
        );

        this.alpha = ThemeToggle.CONFIG.CONTAINER_ALPHA;

        // logger.debug('ThemeToggle created');
    }

    private createUI(): void {
        const totalWidth = this.calculateTotalWidth();
        const totalHeight = this.buttonHeight;

        this.background = new Graphics();

        this.background
            .roundRect(
                -ThemeToggle.CONFIG.CONTAINER_PADDING,
                -ThemeToggle.CONFIG.CONTAINER_PADDING,
                totalWidth + ThemeToggle.CONFIG.CONTAINER_EXTRA_PADDING,
                totalHeight + ThemeToggle.CONFIG.CONTAINER_EXTRA_PADDING,
                ThemeToggle.CONFIG.CONTAINER_BORDER_RADIUS
            )
            .fill({
                color: this.themeConfig.colors.surface,
                alpha: ThemeToggle.CONFIG.CONTAINER_ALPHA,
            })
            .stroke({
                width: ThemeToggle.CONFIG.CONTAINER_STROKE_WIDTH,
                color: this.themeConfig.colors.primary,
                alpha: ThemeToggle.CONFIG.STROKE_ALPHA,
            });

        this.addChild(this.background);

        ThemeToggle.themeConfigs.forEach((config, index) => {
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

        const background = new Graphics();

        this.drawButtonBackground(background, false, false);

        container.addChild(background);

        const textStyle = new TextStyle({
            fontFamily: ThemeToggle.CONFIG.FONT_FAMILY,
            fontSize: ThemeToggle.CONFIG.FONT_SIZE,
            fill: this.themeConfig.colors.text,
            align: 'center',
        });

        const text = new Text({
            text: label,
            style: textStyle,
        });

        text.anchor.set(ThemeToggle.CONFIG.TEXT_ANCHOR);
        text.position.set(this.buttonWidth / 2, this.buttonHeight / 2);

        container.addChild(text);

        container.on('pointerdown', () => this.onButtonClick(theme));
        container.on('pointerover', () => this.onButtonHover(background, true));
        container.on('pointerout', () => this.onButtonHover(background, false));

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

    private drawButtonBackground(
        background: Graphics,
        isSelected: boolean,
        isHover: boolean
    ): void {
        background.clear();

        let fillColor: number;
        let fillAlpha: number;
        let strokeWidth: number;
        let strokeAlpha: number;

        if (isSelected) {
            fillColor = this.themeConfig.colors.primary;
            fillAlpha = ThemeToggle.CONFIG.SELECTED_ALPHA;
            strokeWidth = ThemeToggle.CONFIG.SELECTED_STROKE_WIDTH;
            strokeAlpha = ThemeToggle.CONFIG.NORMAL_ALPHA;
        } else if (isHover) {
            fillColor = this.themeConfig.colors.primary;
            fillAlpha = ThemeToggle.CONFIG.HOVER_ALPHA;
            strokeWidth = ThemeToggle.CONFIG.NORMAL_STROKE_WIDTH;
            strokeAlpha = ThemeToggle.CONFIG.STROKE_ALPHA;
        } else {
            fillColor = this.themeConfig.colors.background;
            fillAlpha = ThemeToggle.CONFIG.NORMAL_ALPHA;
            strokeWidth = ThemeToggle.CONFIG.NORMAL_STROKE_WIDTH;
            strokeAlpha = ThemeToggle.CONFIG.STROKE_ALPHA;
        }

        background
            .roundRect(
                0,
                0,
                this.buttonWidth,
                this.buttonHeight,
                ThemeToggle.CONFIG.BUTTON_BORDER_RADIUS
            )
            .fill({ color: fillColor, alpha: fillAlpha })
            .stroke({
                width: strokeWidth,
                color: this.themeConfig.colors.primary,
                alpha: strokeAlpha,
            });
    }

    private onButtonClick(theme: Theme): void {
        logger.info('Theme button clicked', { theme });

        themeManager.setTheme(theme);

        this.updateSelection();
    }

    private onButtonHover(background: Graphics, isHover: boolean): void {
        this.drawButtonBackground(background, false, isHover);
    }

    private updateSelection(): void {
        const currentTheme = themeManager.getCurrentTheme();

        this.buttons.forEach(button => {
            button.isSelected = button.theme === currentTheme;

            this.drawButtonBackground(button.background, button.isSelected, false);
        });
    }

    private calculateTotalWidth(): number {
        return (
            this.buttonWidth * ThemeToggle.CONFIG.THEME_COUNT +
            this.spacing * (ThemeToggle.CONFIG.THEME_COUNT - 1)
        );
    }

    private calculateTotalContainerWidth(): number {
        return this.calculateTotalWidth() + ThemeToggle.CONFIG.CONTAINER_EXTRA_PADDING;
    }

    private calculateTotalContainerHeight(): number {
        return this.buttonHeight + ThemeToggle.CONFIG.CONTAINER_EXTRA_PADDING;
    }

    updateTheme(themeConfig: ThemeConfig): void {
        this.themeConfig = themeConfig;

        this.background.clear();

        const totalWidth = this.calculateTotalContainerWidth();
        const totalHeight = this.calculateTotalContainerHeight();

        this.background
            .roundRect(
                -ThemeToggle.CONFIG.CONTAINER_PADDING,
                -ThemeToggle.CONFIG.CONTAINER_PADDING,
                totalWidth,
                totalHeight,
                ThemeToggle.CONFIG.CONTAINER_BORDER_RADIUS
            )
            .fill({
                color: this.themeConfig.colors.surface,
                alpha: ThemeToggle.CONFIG.CONTAINER_ALPHA,
            })
            .stroke({
                width: ThemeToggle.CONFIG.CONTAINER_STROKE_WIDTH,
                color: this.themeConfig.colors.primary,
                alpha: ThemeToggle.CONFIG.STROKE_ALPHA,
            });

        this.buttons.forEach(button => {
            button.text.style.fill = this.themeConfig.colors.text;
        });

        this.updateSelection();
    }

    positionInCorner(
        canvasWidth: number,
        canvasHeight: number,
        corner: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' = 'top-right'
    ): void {
        const totalWidth = this.calculateTotalContainerWidth();
        const totalHeight = this.calculateTotalContainerHeight();

        switch (corner) {
            case 'top-left':
                this.position.set(
                    ThemeToggle.CONFIG.CORNER_MARGIN,
                    ThemeToggle.CONFIG.CORNER_MARGIN
                );

                break;

            case 'top-right':
                this.position.set(
                    canvasWidth - totalWidth - ThemeToggle.CONFIG.CORNER_MARGIN,
                    ThemeToggle.CONFIG.CORNER_MARGIN
                );

                break;

            case 'bottom-left':
                this.position.set(
                    ThemeToggle.CONFIG.CORNER_MARGIN,
                    canvasHeight - totalHeight - ThemeToggle.CONFIG.CORNER_MARGIN
                );

                break;

            case 'bottom-right':
                this.position.set(
                    canvasWidth - totalWidth - ThemeToggle.CONFIG.CORNER_MARGIN,
                    canvasHeight - totalHeight - ThemeToggle.CONFIG.CORNER_MARGIN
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
