import { Container, Graphics, Text, TextStyle } from 'pixi.js';

import { performanceMonitor } from '../utils/performance';

import type { ThemeConfig } from '../types/theme';

const PANEL_WIDTH = 300;
const PANEL_HEIGHT = 130;
const PANEL_CONTENT_HEIGHT = 120;

export class PerformancePanel extends Container {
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
        this.position.set(10, 10);
        this.alpha = 0.8;

        // Start updating stats
        this.startUpdating();

        // logger.debug('PerformancePanel created');
    }

    private createUI(): void {
        this.background = new Graphics();
        this.background
            .rect(0, 0, PANEL_WIDTH, PANEL_HEIGHT)
            .fill({ color: this.themeConfig.colors.surface, alpha: 0.9 })
            .stroke({ width: 1, color: this.themeConfig.colors.primary });
        this.addChild(this.background);

        const headerStyle = new TextStyle({
            fontFamily: 'monospace',
            fontSize: 14,
            fill: this.themeConfig.colors.primary,
            fontWeight: 'bold',
        });

        const statsStyle = new TextStyle({
            fontFamily: 'monospace',
            fontSize: 12,
            fill: this.themeConfig.colors.text,
            lineHeight: 14,
        });

        this.fpsText = new Text({
            text: 'FPS: 60',
            style: headerStyle,
        });

        this.fpsText.position.set(10, 10);
        this.addChild(this.fpsText);

        this.statsText = new Text({
            text: 'Frame: 16.67ms\nUpdate: 0.00ms\nRender: 0.00ms',
            style: statsStyle,
        });

        this.statsText.position.set(10, 35);
        this.addChild(this.statsText);

        this.memoryText = new Text({
            text: 'Memory: N/A',
            style: statsStyle,
        });

        this.memoryText.position.set(10, 100);
        this.addChild(this.memoryText);

        this.visible = this.isVisible;
    }

    private startUpdating(): void {
        // Update every 500ms for readability
        this.updateInterval = window.setInterval(() => {
            this.updateStats();
        }, 500);
    }

    private updateStats(): void {
        if (!this.visible) return;

        const stats = performanceMonitor.getStats();
        const fps = Math.round(stats.averageFPS);
        let fpsColor = this.themeConfig.colors.success;

        if (fps < 30) {
            fpsColor = this.themeConfig.colors.error;
        } else if (fps < 45) {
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
            const usedMB = (stats.memoryUsage.used / 1024 / 1024).toFixed(1);
            const totalMB = (stats.memoryUsage.total / 1024 / 1024).toFixed(1);

            this.memoryText.text = `Memory: ${usedMB}MB / ${totalMB}MB`;
        } else {
            this.memoryText.text = 'Memory: N/A';
        }
    }

    updateTheme(themeConfig: ThemeConfig): void {
        this.themeConfig = themeConfig;

        this.background.clear();
        this.background
            .rect(0, 0, PANEL_WIDTH, PANEL_CONTENT_HEIGHT)
            .fill({ color: this.themeConfig.colors.surface, alpha: 0.9 })
            .stroke({ width: 1, color: this.themeConfig.colors.primary, alpha: 0.5 });

        if (this.fpsText.style instanceof TextStyle) {
            this.fpsText.style.fill = this.themeConfig.colors.primary;
        }

        if (this.statsText.style instanceof TextStyle) {
            this.statsText.style.fill = this.themeConfig.colors.text;
        }

        if (this.memoryText.style instanceof TextStyle) {
            this.memoryText.style.fill = this.themeConfig.colors.text;
        }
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

    show(): void {
        if (!this.isVisible) {
            this.toggle();
        }
    }

    hide(): void {
        if (this.isVisible) {
            this.toggle();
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
