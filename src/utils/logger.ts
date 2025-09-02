export enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
}

interface LogEntry {
    timestamp: number;
    level: LogLevel;
    message: string;
    data?: unknown;
    stack?: string | undefined;
}

interface PerformanceMetrics {
    fps: number;
    renderTime: number;
    updateTime: number;
    totalTime: number;
    memoryUsage?: number;
}

class Logger {
    private level: LogLevel = LogLevel.INFO;
    private logs: LogEntry[] = [];
    private maxLogs = 1000;
    private performanceMetrics: PerformanceMetrics = {
        fps: 0,
        renderTime: 0,
        updateTime: 0,
        totalTime: 0,
    };

    constructor(level: LogLevel = LogLevel.INFO) {
        this.level = level;

        // Performance monitoring
        this.startPerformanceMonitoring();
    }

    setLevel(level: LogLevel): void {
        this.level = level;
    }

    debug(message: string, data?: unknown): void {
        this.log(LogLevel.DEBUG, message, data);
    }

    info(message: string, data?: unknown): void {
        this.log(LogLevel.INFO, message, data);
    }

    warn(message: string, data?: unknown): void {
        this.log(LogLevel.WARN, message, data);
    }

    error(message: string, data?: unknown, error?: Error): void {
        this.log(LogLevel.ERROR, message, data, error?.stack);
    }

    private log(level: LogLevel, message: string, data?: unknown, stack?: string): void {
        if (level < this.level) return;

        const entry: LogEntry = {
            timestamp: Date.now(),
            level,
            message,
            data,
            stack,
        };

        this.logs.push(entry);

        // Keep log history manageable
        if (this.logs.length > this.maxLogs) {
            this.logs.shift();
        }

        // Console output with colors
        this.consoleOutput(entry);
    }

    private consoleOutput(entry: LogEntry): void {
        const timestamp = new Date(entry.timestamp).toISOString();
        const levelName = LogLevel[entry.level];
        const prefix = `[${timestamp}] [${levelName}]`;

        switch (entry.level) {
            case LogLevel.DEBUG:
                console.debug(`%c${prefix} ${entry.message}`, 'color: #666', entry.data);
                break;
            case LogLevel.INFO:
                console.info(`%c${prefix} ${entry.message}`, 'color: #0066cc', entry.data);
                break;
            case LogLevel.WARN:
                console.warn(`%c${prefix} ${entry.message}`, 'color: #ff9900', entry.data);
                break;
            case LogLevel.ERROR:
                console.error(`%c${prefix} ${entry.message}`, 'color: #cc0000', entry.data);
                if (entry.stack) {
                    console.error(entry.stack);
                }
                break;
        }
    }

    getLogs(): LogEntry[] {
        return [...this.logs];
    }

    clearLogs(): void {
        this.logs = [];
    }

    updatePerformanceMetrics(metrics: Partial<PerformanceMetrics>): void {
        this.performanceMetrics = { ...this.performanceMetrics, ...metrics };
    }

    getPerformanceMetrics(): PerformanceMetrics {
        return { ...this.performanceMetrics };
    }

    private startPerformanceMonitoring(): void {
        // Monitor memory usage if available
        if ('memory' in performance) {
            setInterval(() => {
                const perfWithMemory = performance as Performance & {
                    memory?: {
                        usedJSHeapSize: number;
                        totalJSHeapSize: number;
                        jsHeapSizeLimit: number;
                    };
                };
                const memory = perfWithMemory.memory;
                if (memory) {
                    this.performanceMetrics.memoryUsage = memory.usedJSHeapSize;
                }
            }, 5000);
        }
    }

    logPerformanceMetrics(): void {
        this.debug('Performance Metrics', this.performanceMetrics);
    }
}

// Global logger instance
export const logger = new Logger(
    process.env.NODE_ENV === 'development' ? LogLevel.DEBUG : LogLevel.INFO
);

export default logger;
