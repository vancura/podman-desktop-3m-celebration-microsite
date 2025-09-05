import { Container, Text, TextStyle } from 'pixi.js';

import { logger } from '../utils/logger';
import { SymmetricalParticles } from './SymmetricalParticles';

import type { ThemeConfig } from '../types/theme';

export class CelebrationScene extends Container {
    private static readonly CONFIG = {
        // Layout and positioning constants.
        Z_INDEX_ABOVE_BACKGROUND: 10, // above background but below UI
        TITLE_VERTICAL_OFFSET: 50,
        SUBTITLE_VERTICAL_OFFSET: 50,

        // Typography constants.
        TITLE_FONT_SIZE: 48,
        SUBTITLE_FONT_SIZE: 24,
        FONT_FAMILY: 'system-ui, -apple-system, sans-serif',

        // Drop shadow constants.
        DROP_SHADOW_ALPHA: 0.8,
        DROP_SHADOW_BLUR: 4,
        DROP_SHADOW_ANGLE: Math.PI / 6,
        DROP_SHADOW_DISTANCE: 6,

        // Content constants.
        TITLE_TEXT: 'Podman Desktop\n3 Million Downloads!',
        SUBTITLE_TEXT: 'Thank you to our amazing community!',

        // Anchor position (center).
        CENTER_ANCHOR: 0.5,
    };

    private titleText: Text | undefined;
    private subtitleText: Text | undefined;
    private particles: SymmetricalParticles | undefined;
    private currentThemeConfig: ThemeConfig;
    private isInitialized = false;

    constructor(themeConfig: ThemeConfig) {
        super();

        this.currentThemeConfig = themeConfig;
        this.titleText = undefined;
        this.subtitleText = undefined;
        this.particles = undefined;
        this.zIndex = CelebrationScene.CONFIG.Z_INDEX_ABOVE_BACKGROUND;

        /*
        logger.debug('CelebrationScene constructor', {
            theme: themeConfig.theme,
            zIndex: this.zIndex,
        });
        */
    }

    async initialize(screenWidth: number, screenHeight: number): Promise<void> {
        const initStartTime = performance.now();

        try {
            logger.info('Initializing celebration scene', {
                screenWidth,
                screenHeight,
                theme: this.currentThemeConfig.theme,
            });

            this.createTitleText();
            this.createSubtitleText();
            this.createParticles();
            this.updateLayout(screenWidth, screenHeight);

            this.isInitialized = true;

            const initEndTime = performance.now();

            logger.info('Celebration scene initialized successfully', {
                initTime: initEndTime - initStartTime,
                childrenCount: this.children.length,
            });
        } catch (error) {
            const initEndTime = performance.now();

            logger.error('Failed to initialize celebration scene', {
                error,
                initTime: initEndTime - initStartTime,
            });
            throw error;
        }
    }

    private createTitleText(): void {
        const titleStyle = new TextStyle({
            fontFamily: CelebrationScene.CONFIG.FONT_FAMILY,
            fontSize: CelebrationScene.CONFIG.TITLE_FONT_SIZE,
            fontWeight: 'bold',
            fill: this.currentThemeConfig.colors.primary,
            align: 'center',
            dropShadow: {
                color: this.currentThemeConfig.colors.background,
                alpha: CelebrationScene.CONFIG.DROP_SHADOW_ALPHA,
                blur: CelebrationScene.CONFIG.DROP_SHADOW_BLUR,
                angle: CelebrationScene.CONFIG.DROP_SHADOW_ANGLE,
                distance: CelebrationScene.CONFIG.DROP_SHADOW_DISTANCE,
            },
        });

        this.titleText = new Text({
            text: CelebrationScene.CONFIG.TITLE_TEXT,
            style: titleStyle,
        });

        this.titleText.anchor.set(CelebrationScene.CONFIG.CENTER_ANCHOR);
        this.addChild(this.titleText);

        /*
        logger.debug('Title text created', {
            text: this.titleText.text,
            fontSize: titleStyle.fontSize,
        });
        */
    }

    private createSubtitleText(): void {
        const subtitleStyle = new TextStyle({
            fontFamily: CelebrationScene.CONFIG.FONT_FAMILY,
            fontSize: CelebrationScene.CONFIG.SUBTITLE_FONT_SIZE,
            fill: this.currentThemeConfig.colors.text,
            align: 'center',
        });

        this.subtitleText = new Text({
            text: CelebrationScene.CONFIG.SUBTITLE_TEXT,
            style: subtitleStyle,
        });

        this.subtitleText.anchor.set(CelebrationScene.CONFIG.CENTER_ANCHOR);
        this.addChild(this.subtitleText);

        /*
        logger.debug('Subtitle text created', {
            text: this.subtitleText.text,
            fontSize: subtitleStyle.fontSize,
        });
        */
    }

    private createParticles(): void {
        this.particles = new SymmetricalParticles(this.currentThemeConfig);

        this.addChild(this.particles);

        // logger.debug('Particles created and added to scene');
    }

    updateLayout(screenWidth: number, screenHeight: number): void {
        if (this.isInitialized) {
            const centerX = this.calculateCenterX(screenWidth);
            const centerY = this.calculateCenterY(screenHeight);

            if (this.titleText) {
                this.titleText.position.set(
                    centerX,
                    centerY - CelebrationScene.CONFIG.TITLE_VERTICAL_OFFSET
                );
            }

            if (this.subtitleText) {
                this.subtitleText.position.set(
                    centerX,
                    centerY + CelebrationScene.CONFIG.SUBTITLE_VERTICAL_OFFSET
                );
            }

            if (this.particles) {
                this.particles.resize(screenWidth, screenHeight);
            }

            /*
            logger.debug('Scene layout updated', {
                screenWidth,
                screenHeight,
                centerX,
                centerY,
            });
            */
        }
    }

    private calculateCenterX(screenWidth: number): number {
        return screenWidth / 2;
    }

    private calculateCenterY(screenHeight: number): number {
        return screenHeight / 2;
    }

    updateTheme(themeConfig: ThemeConfig): void {
        this.currentThemeConfig = themeConfig;

        if (this.titleText) {
            this.titleText.style.fill = themeConfig.colors.primary;
            this.titleText.style.dropShadow = {
                color: themeConfig.colors.background,
                alpha: CelebrationScene.CONFIG.DROP_SHADOW_ALPHA,
                blur: CelebrationScene.CONFIG.DROP_SHADOW_BLUR,
                angle: CelebrationScene.CONFIG.DROP_SHADOW_ANGLE,
                distance: CelebrationScene.CONFIG.DROP_SHADOW_DISTANCE,
            };
        }

        if (this.subtitleText) {
            this.subtitleText.style.fill = themeConfig.colors.text;
        }

        this.particles?.updateTheme(themeConfig);

        // logger.debug('Scene theme updated', { theme: themeConfig.theme });
    }

    updateAnimations(): void {
        this.particles?.updateAnimations();
    }

    resize(screenWidth: number, screenHeight: number): void {
        this.updateLayout(screenWidth, screenHeight);
    }

    destroy(): void {
        const destroyStartTime = performance.now();

        try {
            /*
            logger.debug('Destroying celebration scene', {
                childrenCount: this.children.length,
                isInitialized: this.isInitialized,
            });
            */

            this.particles?.destroy();
            this.removeChildren();

            this.titleText = undefined;
            this.subtitleText = undefined;
            this.particles = undefined;
            this.isInitialized = false;

            super.destroy();

            const destroyEndTime = performance.now();

            /*
            logger.debug('Celebration scene destroyed', {
                destroyTime: destroyEndTime - destroyStartTime,
            });
            */
        } catch (error) {
            logger.error('Error destroying celebration scene', error);
        }
    }
}
