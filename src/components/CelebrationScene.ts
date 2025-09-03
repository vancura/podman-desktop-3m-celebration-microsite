import { Container, Text, TextStyle } from 'pixi.js';

import { logger } from '../utils/logger';
import { Particles } from './Particles';

import type { ThemeConfig } from '../types/theme';

export class CelebrationScene extends Container {
    private titleText: Text | undefined;
    private subtitleText: Text | undefined;
    private particles: Particles | undefined;
    private currentThemeConfig: ThemeConfig;
    private isInitialized = false;

    constructor(themeConfig: ThemeConfig) {
        super();

        this.currentThemeConfig = themeConfig;
        this.titleText = undefined;
        this.subtitleText = undefined;
        this.particles = undefined;
        this.zIndex = 10; // above background but below UI

        logger.debug('CelebrationScene constructor', {
            theme: themeConfig.theme,
            zIndex: this.zIndex,
        });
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
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: 48,
            fontWeight: 'bold',
            fill: this.currentThemeConfig.colors.primary,
            align: 'center',
            dropShadow: {
                color: this.currentThemeConfig.colors.background,
                alpha: 0.8,
                blur: 4,
                angle: Math.PI / 6,
                distance: 6,
            },
        });

        this.titleText = new Text({
            text: 'Podman Desktop\n3 Million Downloads!',
            style: titleStyle,
        });

        this.titleText.anchor.set(0.5);
        this.addChild(this.titleText);

        logger.debug('Title text created', {
            text: this.titleText.text,
            fontSize: titleStyle.fontSize,
        });
    }

    private createSubtitleText(): void {
        const subtitleStyle = new TextStyle({
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: 24,
            fill: this.currentThemeConfig.colors.text,
            align: 'center',
        });

        this.subtitleText = new Text({
            text: 'Thank you to our amazing community!',
            style: subtitleStyle,
        });

        this.subtitleText.anchor.set(0.5);
        this.addChild(this.subtitleText);

        logger.debug('Subtitle text created', {
            text: this.subtitleText.text,
            fontSize: subtitleStyle.fontSize,
        });
    }

    private createParticles(): void {
        this.particles = new Particles(this.currentThemeConfig);
        this.addChild(this.particles);

        logger.debug('Particles created and added to scene');
    }

    updateLayout(screenWidth: number, screenHeight: number): void {
        if (!this.isInitialized) {
            return;
        }

        const centerX = screenWidth / 2;
        const centerY = screenHeight / 2;

        if (this.titleText) {
            this.titleText.position.set(centerX, centerY - 50);
        }

        if (this.subtitleText) {
            this.subtitleText.position.set(centerX, centerY + 50);
        }

        if (this.particles) {
            this.particles.resize(screenWidth, screenHeight);
        }

        logger.debug('Scene layout updated', {
            screenWidth,
            screenHeight,
            centerX,
            centerY,
        });
    }

    updateTheme(themeConfig: ThemeConfig): void {
        this.currentThemeConfig = themeConfig;

        if (this.titleText && this.titleText.style instanceof TextStyle) {
            this.titleText.style.fill = themeConfig.colors.primary;
            this.titleText.style.dropShadow = {
                color: themeConfig.colors.background,
                alpha: 0.8,
                blur: 4,
                angle: Math.PI / 6,
                distance: 6,
            };
        }

        if (this.subtitleText && this.subtitleText.style instanceof TextStyle) {
            this.subtitleText.style.fill = themeConfig.colors.text;
        }

        this.particles?.updateTheme(themeConfig);

        logger.debug('Scene theme updated', { theme: themeConfig.theme });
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
            logger.debug('Destroying celebration scene', {
                childrenCount: this.children.length,
                isInitialized: this.isInitialized,
            });

            this.particles?.destroy();
            this.removeChildren();

            this.titleText = undefined;
            this.subtitleText = undefined;
            this.particles = undefined;
            this.isInitialized = false;

            super.destroy();

            const destroyEndTime = performance.now();

            logger.debug('Celebration scene destroyed', {
                destroyTime: destroyEndTime - destroyStartTime,
            });
        } catch (error) {
            logger.error('Error destroying celebration scene', error);
        }
    }
}
