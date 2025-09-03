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
    private static readonly CONFIG = {
        // Performance thresholds and timing constants.
        TARGET_FPS: 60,
        FPS_DROP_THRESHOLD: 55, // below this is considered dropped
        POOR_PERFORMANCE_THRESHOLD: 30,

        // Frame tracking configuration.
        FRAME_HISTORY_SIZE: 60, // track last 60 frames for average

        // Update intervals (in frame counts).
        MEMORY_UPDATE_INTERVAL: 60, // update memory every 60 frames
        PERFORMANCE_LOG_INTERVAL: 300, // log every 300 frames (5 seconds at 60fps)

        // Time conversion constants.
        MS_TO_SECONDS: 1000,
        BYTES_TO_MB: 1024 * 1024,

        // Display precision constants.
        FPS_DECIMAL_PLACES: 1,
        TIME_DECIMAL_PLACES: 2,
        MEMORY_DECIMAL_PLACES: 1,
    };

    private readonly stats: PerformanceStats;

    private frameCount = 0;
    private lastTime = 0;
    private frameHistory: number[] = [];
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

        // Update memory usage periodically.
        if (this.frameCount % PerformanceMonitor.CONFIG.MEMORY_UPDATE_INTERVAL === 0) {
            this.updateMemoryUsage();
        }

        // Log performance every interval.
        if (this.frameCount % PerformanceMonitor.CONFIG.PERFORMANCE_LOG_INTERVAL === 0) {
            this.logPerformanceStats();
        }
    }

    private updateFPS(deltaTime: number): void {
        this.stats.fps = PerformanceMonitor.CONFIG.MS_TO_SECONDS / deltaTime;

        // Track frame history for average calculation.
        this.frameHistory.push(this.stats.fps);

        if (this.frameHistory.length > PerformanceMonitor.CONFIG.FRAME_HISTORY_SIZE) {
            this.frameHistory.shift();
        }

        // Calculate average FPS.
        const sum = this.frameHistory.reduce((a, b) => a + b, 0);

        this.stats.averageFPS = sum / this.frameHistory.length;

        // Count dropped frames
        if (this.stats.fps < PerformanceMonitor.CONFIG.FPS_DROP_THRESHOLD) {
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

        const memoryUsage = this.stats.memoryUsage?.used;

        logger.updatePerformanceMetrics({
            fps: this.stats.averageFPS,
            renderTime: this.stats.renderTime,
            updateTime: this.stats.updateTime,
            totalTime: this.stats.totalTime,
            ...(memoryUsage !== undefined && { memoryUsage }),
        });

        if (this.stats.averageFPS < PerformanceMonitor.CONFIG.POOR_PERFORMANCE_THRESHOLD) {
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

        const memoryMB = memory
            ? `${(memory.used / PerformanceMonitor.CONFIG.BYTES_TO_MB).toFixed(PerformanceMonitor.CONFIG.MEMORY_DECIMAL_PLACES)}MB`
            : 'N/A';

        return [
            `FPS: ${this.stats.fps.toFixed(PerformanceMonitor.CONFIG.FPS_DECIMAL_PLACES)} (avg: ${this.stats.averageFPS.toFixed(PerformanceMonitor.CONFIG.FPS_DECIMAL_PLACES)})`,
            `Frame: ${this.stats.frameTime.toFixed(PerformanceMonitor.CONFIG.TIME_DECIMAL_PLACES)}ms`,
            `Update: ${this.stats.updateTime.toFixed(PerformanceMonitor.CONFIG.TIME_DECIMAL_PLACES)}ms`,
            `Render: ${this.stats.renderTime.toFixed(PerformanceMonitor.CONFIG.TIME_DECIMAL_PLACES)}ms`,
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

    // Static getters to expose constants for external use (e.g., PerformancePanel)
    static get BYTES_TO_MEGABYTES(): number {
        return PerformanceMonitor.CONFIG.BYTES_TO_MB;
    }

    static get PERFORMANCE_THRESHOLDS() {
        return {
            TARGET_FPS: PerformanceMonitor.CONFIG.TARGET_FPS,
            FPS_DROP: PerformanceMonitor.CONFIG.FPS_DROP_THRESHOLD,
            POOR_PERFORMANCE: PerformanceMonitor.CONFIG.POOR_PERFORMANCE_THRESHOLD,
        };
    }
}

export const performanceMonitor = new PerformanceMonitor();
