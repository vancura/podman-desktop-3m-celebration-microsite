import { Container, Graphics, Text, TextStyle } from 'pixi.js';

import { performanceMonitor } from '../utils/performance';

import type { ThemeConfig } from '../types/theme';

export class PerformancePanel extends Container {
    private static readonly CONFIG = {
        // Panel dimensions and layout.
        PANEL: {
            WIDTH: 300,
            HEIGHT: 130,
            CONTENT_HEIGHT: 120,
        },

        // Positioning and spacing.
        POSITION: { x: 10, y: 10 },
        TEXT_POSITIONS: {
            FPS: { x: 10, y: 10 },
            STATS: { x: 10, y: 35 },
            MEMORY: { x: 10, y: 100 },
        },

        // Visual properties.
        ALPHA: {
            PANEL: 0.8,
            BACKGROUND: 0.9,
            BORDER: 0.5,
        },

        // Typography.
        FONT: {
            FAMILY: 'monospace',
            SIZES: {
                HEADER: 14,
                STATS: 12,
            },
            WEIGHT: {
                BOLD: 'bold',
            },
        },

        // Layout spacing.
        SPACING: {
            LINE_HEIGHT: 14,
        },

        // Styling.
        STROKE_WIDTH: 1,

        // Performance thresholds.
        FPS_THRESHOLDS: {
            LOW: 30,
            MEDIUM: 45,
        },

        // Timing.
        UPDATE_INTERVAL: 500,

        // Memory conversion.
        BYTES_TO_MB: 1024 * 1024,
    } as const;

    private background!: Graphics;
    private fpsText!: Text;
    private statsText!: Text;
    private memoryText!: Text;
    private isVisible: boolean;
    private updateInterval: number | null = null;
    private themeConfig: ThemeConfig;

    constructor(themeConfig: ThemeConfig, initiallyVisible = false) {
        super();

        this.isVisible = initiallyVisible;
        this.themeConfig = themeConfig;

        this.createUI();

        this.position.set(PerformancePanel.CONFIG.POSITION.x, PerformancePanel.CONFIG.POSITION.y);
        this.alpha = PerformancePanel.CONFIG.ALPHA.PANEL;

        this.startUpdating();

        // logger.debug('PerformancePanel created');
    }

    private createUI(): void {
        this.background = new Graphics();

        this.background
            .rect(0, 0, PerformancePanel.CONFIG.PANEL.WIDTH, PerformancePanel.CONFIG.PANEL.HEIGHT)
            .fill({
                color: this.themeConfig.colors.surface,
                alpha: PerformancePanel.CONFIG.ALPHA.BACKGROUND,
            })
            .stroke({
                width: PerformancePanel.CONFIG.STROKE_WIDTH,
                color: this.themeConfig.colors.primary,
            });

        this.addChild(this.background);

        const headerStyle = new TextStyle({
            fontFamily: PerformancePanel.CONFIG.FONT.FAMILY,
            fontSize: PerformancePanel.CONFIG.FONT.SIZES.HEADER,
            fill: this.themeConfig.colors.primary,
            fontWeight: PerformancePanel.CONFIG.FONT.WEIGHT.BOLD,
        });

        const statsStyle = new TextStyle({
            fontFamily: PerformancePanel.CONFIG.FONT.FAMILY,
            fontSize: PerformancePanel.CONFIG.FONT.SIZES.STATS,
            fill: this.themeConfig.colors.text,
            lineHeight: PerformancePanel.CONFIG.SPACING.LINE_HEIGHT,
        });

        this.fpsText = new Text({
            text: 'FPS: 60',
            style: headerStyle,
        });

        this.fpsText.position.set(
            PerformancePanel.CONFIG.TEXT_POSITIONS.FPS.x,
            PerformancePanel.CONFIG.TEXT_POSITIONS.FPS.y
        );

        this.addChild(this.fpsText);

        this.statsText = new Text({
            text: 'Frame: 16.67ms\nUpdate: 0.00ms\nRender: 0.00ms',
            style: statsStyle,
        });

        this.statsText.position.set(
            PerformancePanel.CONFIG.TEXT_POSITIONS.STATS.x,
            PerformancePanel.CONFIG.TEXT_POSITIONS.STATS.y
        );

        this.addChild(this.statsText);

        this.memoryText = new Text({
            text: 'Memory: N/A',
            style: statsStyle,
        });

        this.memoryText.position.set(
            PerformancePanel.CONFIG.TEXT_POSITIONS.MEMORY.x,
            PerformancePanel.CONFIG.TEXT_POSITIONS.MEMORY.y
        );

        this.addChild(this.memoryText);

        this.visible = this.isVisible;
    }

    private startUpdating(): void {
        this.updateInterval = window.setInterval(() => {
            this.updateStats();
        }, PerformancePanel.CONFIG.UPDATE_INTERVAL);
    }

    private updateStats(): void {
        if (this.visible) {
            const stats = performanceMonitor.getStats();
            const fps = Math.round(stats.averageFPS);

            let fpsColor = this.themeConfig.colors.success;

            if (fps < PerformancePanel.CONFIG.FPS_THRESHOLDS.LOW) {
                fpsColor = this.themeConfig.colors.error;
            } else if (fps < PerformancePanel.CONFIG.FPS_THRESHOLDS.MEDIUM) {
                fpsColor = this.themeConfig.colors.warning;
            }

            this.fpsText.text = `FPS: ${fps} (${Math.round(stats.fps)})`;
            this.fpsText.style.fill = fpsColor;

            this.statsText.text = [
                `Frame: ${stats.frameTime.toFixed(2)}ms`,
                `Update: ${stats.updateTime.toFixed(2)}ms`,
                `Render: ${stats.renderTime.toFixed(2)}ms`,
                `Dropped: ${stats.droppedFrames}`,
            ].join('\n');

            if (stats.memoryUsage) {
                const usedMB = (
                    stats.memoryUsage.used / PerformancePanel.CONFIG.BYTES_TO_MB
                ).toFixed(1);

                const totalMB = (
                    stats.memoryUsage.total / PerformancePanel.CONFIG.BYTES_TO_MB
                ).toFixed(1);

                this.memoryText.text = `Memory: ${usedMB}MB / ${totalMB}MB`;
            } else {
                this.memoryText.text = 'Memory: N/A';
            }
        }
    }

    updateTheme(themeConfig: ThemeConfig): void {
        this.themeConfig = themeConfig;
        this.background.clear();
        this.background
            .rect(
                0,
                0,
                PerformancePanel.CONFIG.PANEL.WIDTH,
                PerformancePanel.CONFIG.PANEL.CONTENT_HEIGHT
            )
            .fill({
                color: this.themeConfig.colors.surface,
                alpha: PerformancePanel.CONFIG.ALPHA.BACKGROUND,
            })
            .stroke({
                width: PerformancePanel.CONFIG.STROKE_WIDTH,
                color: this.themeConfig.colors.primary,
                alpha: PerformancePanel.CONFIG.ALPHA.BORDER,
            });

        this.fpsText.style.fill = this.themeConfig.colors.primary;
        this.statsText.style.fill = this.themeConfig.colors.text;
        this.memoryText.style.fill = this.themeConfig.colors.text;
    }

    toggle(): void {
        this.isVisible = !this.isVisible;
        this.visible = this.isVisible;

        if (this.isVisible) {
            this.updateStats();

            // logger.debug('Performance panel shown');
        } else {
            // logger.debug('Performance panel hidden');
        }
    }

    destroy(): void {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }

        super.destroy();

        // logger.debug('PerformancePanel destroyed');
    }
}
