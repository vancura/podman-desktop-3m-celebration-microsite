/* eslint-disable perfectionist/sort-imports */
import { logger } from '../utils/logger';

import type { Application } from 'pixi.js';
import type { CelebrationScene } from './CelebrationScene';
import type { PerformancePanel } from './PerformancePanel';
import type { ThemeToggle } from './ThemeToggle';
import type { TilingBackground } from './TilingBackground';
/* eslint-enable perfectionist/sort-imports */

interface LayoutComponents {
    tilingBackground?: TilingBackground;
    celebrationScene?: CelebrationScene;
    performancePanel?: PerformancePanel;
    themeToggle?: ThemeToggle;
}

export class LayoutManager {
    private app: Application;
    private components: LayoutComponents = {};
    private currentWidth = 0;
    private currentHeight = 0;

    constructor(app: Application) {
        this.app = app;
        this.currentWidth = app.screen.width;
        this.currentHeight = app.screen.height;

        logger.debug('LayoutManager constructor', {
            initialWidth: this.currentWidth,
            initialHeight: this.currentHeight,
        });
    }

    setComponents(components: LayoutComponents): void {
        this.components = { ...components };

        logger.debug('Layout components registered', {
            tilingBackground: !!components.tilingBackground,
            celebrationScene: !!components.celebrationScene,
            performancePanel: !!components.performancePanel,
            themeToggle: !!components.themeToggle,
        });
    }

    updateComponent<K extends keyof LayoutComponents>(
        componentName: K,
        component: LayoutComponents[K]
    ): void {
        // eslint-disable-next-line security/detect-object-injection
        this.components[componentName] = component;

        logger.debug(`Layout component '${componentName}' updated`, {
            hasComponent: !!component,
        });
    }

    handleResize(width: number, height: number): void {
        const resizeStartTime = performance.now();

        try {
            this.app.renderer.resize(width, height);

            this.currentWidth = width;
            this.currentHeight = height;

            this.updateAllLayouts();

            const resizeEndTime = performance.now();

            logger.debug('Resize handled successfully', {
                width,
                height,
                resizeTime: resizeEndTime - resizeStartTime,
                componentsUpdated: Object.keys(this.components).filter(
                    key => this.components[key as keyof LayoutComponents]
                ).length,
            });
        } catch (error) {
            logger.error('Error during resize handling', {
                error,
                targetWidth: width,
                targetHeight: height,
            });
        }
    }

    private updateAllLayouts(): void {
        const { tilingBackground, celebrationScene, themeToggle } = this.components;

        if (tilingBackground) {
            tilingBackground.resize(this.currentWidth, this.currentHeight);
        }

        if (celebrationScene) {
            celebrationScene.resize(this.currentWidth, this.currentHeight);
        }

        if (themeToggle) {
            themeToggle.positionInCorner(this.currentWidth, this.currentHeight, 'top-right');
        }

        // Performance panel manages its own positioning.

        logger.debug('All component layouts updated', {
            width: this.currentWidth,
            height: this.currentHeight,
        });
    }

    getCurrentDimensions(): { width: number; height: number } {
        return {
            width: this.currentWidth,
            height: this.currentHeight,
        };
    }

    forceLayoutUpdate(): void {
        logger.debug('Forcing layout update');
        this.updateAllLayouts();
    }

    positionComponent(
        component: { position: { x: number; y: number } },
        x: number,
        y: number
    ): void {
        component.position.x = x;
        component.position.y = y;

        logger.debug('Component positioned', { x, y });
    }

    centerComponent(component: {
        position: { x: number; y: number };
        anchor?: { set(x: number, y?: number): void };
    }): void {
        const centerX = this.currentWidth / 2;
        const centerY = this.currentHeight / 2;

        if (component.anchor) {
            component.anchor.set(0.5);
        }

        component.position.x = centerX;
        component.position.y = centerY;

        logger.debug('Component centered', {
            centerX,
            centerY,
            screenWidth: this.currentWidth,
            screenHeight: this.currentHeight,
        });
    }

    getSafeAreaBounds(): {
        x: number;
        y: number;
        width: number;
        height: number;
    } {
        const padding = 20;

        return {
            x: padding,
            y: padding,
            width: this.currentWidth - padding * 2,
            height: this.currentHeight - padding * 2,
        };
    }

    destroy(): void {
        const destroyStartTime = performance.now();

        try {
            logger.debug('Destroying layout manager', {
                componentsCount: Object.keys(this.components).length,
            });

            this.components = {};

            const destroyEndTime = performance.now();

            logger.debug('Layout manager destroyed', {
                destroyTime: destroyEndTime - destroyStartTime,
            });
        } catch (error) {
            logger.error('Error destroying layout manager', error);
        }
    }
}
