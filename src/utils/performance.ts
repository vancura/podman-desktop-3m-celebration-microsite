import { logger } from './logger';

interface PerformanceStats {
    fps: number;
    frameTime: number;
    renderTime: number;
    updateTime: number;
    totalTime: number;
    droppedFrames: number;
    averageFPS: number;
    memoryUsage?: {
        used: number;
        total: number;
        limit: number;
    };
}

export class PerformanceMonitor {
    private stats: PerformanceStats;
    private frameCount = 0;
    private lastTime = 0;
    private frameHistory: number[] = [];
    private readonly historySize = 60; // Track last 60 frames for average
    private renderStartTime = 0;
    private updateStartTime = 0;
    private isRecording = false;

    constructor() {
        this.stats = {
            fps: 0,
            frameTime: 0,
            renderTime: 0,
            updateTime: 0,
            totalTime: 0,
            droppedFrames: 0,
            averageFPS: 0,
        };

        this.initializeMemoryTracking();
    }

    private initializeMemoryTracking(): void {
        if ('memory' in performance) {
            const perfWithMemory = performance as Performance & {
                memory?: {
                    usedJSHeapSize: number;
                    totalJSHeapSize: number;
                    jsHeapSizeLimit: number;
                };
            };
            const memory = perfWithMemory.memory;
            if (memory) {
                this.stats.memoryUsage = {
                    used: memory.usedJSHeapSize,
                    total: memory.totalJSHeapSize,
                    limit: memory.jsHeapSizeLimit,
                };
            }
        }
    }

    startFrame(): void {
        const now = performance.now();

        if (this.lastTime > 0) {
            const deltaTime = now - this.lastTime;
            this.updateFPS(deltaTime);
            this.stats.frameTime = deltaTime;
            this.stats.totalTime = now;
        }

        this.lastTime = now;
        this.frameCount++;
        this.isRecording = true;
    }

    startUpdate(): void {
        if (this.isRecording) {
            this.updateStartTime = performance.now();
        }
    }

    endUpdate(): void {
        if (this.isRecording && this.updateStartTime > 0) {
            this.stats.updateTime = performance.now() - this.updateStartTime;
        }
    }

    startRender(): void {
        if (this.isRecording) {
            this.renderStartTime = performance.now();
        }
    }

    endRender(): void {
        if (this.isRecording && this.renderStartTime > 0) {
            this.stats.renderTime = performance.now() - this.renderStartTime;
        }
    }

    endFrame(): void {
        this.isRecording = false;

        // Update memory usage periodically
        if (this.frameCount % 60 === 0) {
            this.updateMemoryUsage();
        }

        // Log performance every 300 frames (5 seconds at 60fps)
        if (this.frameCount % 300 === 0) {
            this.logPerformanceStats();
        }
    }

    private updateFPS(deltaTime: number): void {
        this.stats.fps = 1000 / deltaTime;

        // Track frame history for average calculation
        this.frameHistory.push(this.stats.fps);
        if (this.frameHistory.length > this.historySize) {
            this.frameHistory.shift();
        }

        // Calculate average FPS
        const sum = this.frameHistory.reduce((a, b) => a + b, 0);
        this.stats.averageFPS = sum / this.frameHistory.length;

        // Count dropped frames (assuming 60fps target)
        if (this.stats.fps < 55) {
            this.stats.droppedFrames++;
        }
    }

    private updateMemoryUsage(): void {
        if ('memory' in performance) {
            const perfWithMemory = performance as Performance & {
                memory?: {
                    usedJSHeapSize: number;
                    totalJSHeapSize: number;
                    jsHeapSizeLimit: number;
                };
            };
            const memory = perfWithMemory.memory;
            if (memory && this.stats.memoryUsage) {
                this.stats.memoryUsage.used = memory.usedJSHeapSize;
                this.stats.memoryUsage.total = memory.totalJSHeapSize;
                this.stats.memoryUsage.limit = memory.jsHeapSizeLimit;
            }
        }
    }

    private logPerformanceStats(): void {
        logger.logPerformanceMetrics();

        // Update logger with current stats
        const memoryUsage = this.stats.memoryUsage?.used;
        logger.updatePerformanceMetrics({
            fps: this.stats.averageFPS,
            renderTime: this.stats.renderTime,
            updateTime: this.stats.updateTime,
            totalTime: this.stats.totalTime,
            ...(memoryUsage !== undefined && { memoryUsage }),
        });

        // Log warning if performance is poor
        if (this.stats.averageFPS < 30) {
            logger.warn('Poor performance detected', {
                averageFPS: this.stats.averageFPS,
                droppedFrames: this.stats.droppedFrames,
                renderTime: this.stats.renderTime,
                updateTime: this.stats.updateTime,
            });
        }
    }

    getStats(): PerformanceStats {
        return { ...this.stats };
    }

    getFormattedStats(): string {
        const memory = this.stats.memoryUsage;
        const memoryMB = memory ? `${(memory.used / 1024 / 1024).toFixed(1)}MB` : 'N/A';

        return [
            `FPS: ${this.stats.fps.toFixed(1)} (avg: ${this.stats.averageFPS.toFixed(1)})`,
            `Frame: ${this.stats.frameTime.toFixed(2)}ms`,
            `Update: ${this.stats.updateTime.toFixed(2)}ms`,
            `Render: ${this.stats.renderTime.toFixed(2)}ms`,
            `Memory: ${memoryMB}`,
            `Dropped: ${this.stats.droppedFrames}`,
        ].join(' | ');
    }

    reset(): void {
        this.frameCount = 0;
        this.lastTime = 0;
        this.frameHistory = [];
        this.stats.droppedFrames = 0;
        logger.info('Performance monitor reset');
    }
}

export const performanceMonitor = new PerformanceMonitor();
