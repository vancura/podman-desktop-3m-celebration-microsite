import { pixiConfig } from '../config/pixi';
import { logger } from '../utils/logger';
import { soundManager } from '../utils/sound';

import type { PerformancePanel } from './PerformancePanel';

interface ResizeHandler {
    (width: number, height: number): void;
}

interface EventManagerConfig {
    performancePanel?: PerformancePanel;
    onResize?: ResizeHandler;
    enableResize?: boolean;
}

export class EventManager {
    private resizeObserver: ResizeObserver | undefined;
    private performancePanel: PerformancePanel | undefined;
    private onResize: ResizeHandler | undefined;
    private enableResize: boolean;
    private isSetup = false;

    constructor(config: EventManagerConfig = {}) {
        this.performancePanel = config.performancePanel;
        this.onResize = config.onResize;
        this.enableResize = config.enableResize ?? pixiConfig.canvas.resizeToWindow;
        this.resizeObserver = undefined;

        logger.debug('EventManager constructor', {
            enableResize: this.enableResize,
            hasPerformancePanel: !!this.performancePanel,
            hasResizeHandler: !!this.onResize,
        });
    }

    setup(): void {
        if (this.isSetup) {
            logger.warn('EventManager already set up, skipping');
            return;
        }

        try {
            this.setupKeyboardHandlers();
            this.setupResizeHandling();
            this.setupPerformanceMonitoring();

            this.isSetup = true;

            logger.info('Event manager setup complete');
        } catch (error) {
            logger.error('Failed to setup event manager', error);
            throw error;
        }
    }

    updateConfig(config: Partial<EventManagerConfig>): void {
        if (config.performancePanel !== undefined) {
            this.performancePanel = config.performancePanel;
        }

        if (config.onResize !== undefined) {
            this.onResize = config.onResize;
        }

        if (config.enableResize !== undefined) {
            this.enableResize = config.enableResize;

            if (this.isSetup) {
                this.teardownResizeHandling();
                this.setupResizeHandling();
            }
        }

        logger.debug('EventManager config updated', {
            hasPerformancePanel: !!this.performancePanel,
            hasResizeHandler: !!this.onResize,
            enableResize: this.enableResize,
        });
    }

    private setupKeyboardHandlers(): void {
        const keydownHandler = (event: KeyboardEvent): void => {
            switch (event.code) {
                case 'F1':
                    event.preventDefault();
                    this.performancePanel?.toggle();
                    logger.debug('F1 pressed - toggled performance panel');
                    break;

                case 'F2':
                    event.preventDefault();
                    soundManager.toggleMute();
                    logger.debug('F2 pressed - toggled sound mute');
                    break;

                case 'Escape':
                    (document.activeElement as HTMLElement)?.blur();
                    logger.debug('Escape pressed - blurred active element');
                    break;
            }
        };

        window.addEventListener('keydown', keydownHandler);

        logger.debug('Keyboard handlers setup', {
            shortcuts: ['F1 (Performance Panel)', 'F2 (Sound Toggle)', 'Escape (Blur)'],
        });
    }

    private setupResizeHandling(): void {
        if (!this.enableResize || !this.onResize) {
            logger.debug('Resize handling disabled or no handler provided');
            return;
        }

        this.resizeObserver = new ResizeObserver(() => {
            this.handleResize();
        });

        this.resizeObserver.observe(document.body);

        this.handleResize();

        logger.debug('Resize handling setup complete');
    }

    private teardownResizeHandling(): void {
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
            this.resizeObserver = undefined;

            logger.debug('Resize handling torn down');
        }
    }

    private handleResize(): void {
        if (!this.onResize) {
            return;
        }

        const width = window.innerWidth;
        const height = window.innerHeight;

        const clampedWidth = Math.max(
            pixiConfig.canvas.minWidth,
            Math.min(pixiConfig.canvas.maxWidth, width)
        );

        const clampedHeight = Math.max(
            pixiConfig.canvas.minHeight,
            Math.min(pixiConfig.canvas.maxHeight, height)
        );

        this.onResize(clampedWidth, clampedHeight);

        logger.debug('Resize handled', {
            original: { width, height },
            clamped: { width: clampedWidth, height: clampedHeight },
        });
    }

    private setupPerformanceMonitoring(): void {
        if (pixiConfig.performance.enableFPSCounter) {
            logger.debug('Performance monitoring enabled');
        }
    }

    triggerResize(): void {
        this.handleResize();
    }

    destroy(): void {
        const destroyStartTime = performance.now();

        try {
            logger.debug('Destroying event manager', {
                isSetup: this.isSetup,
                hasResizeObserver: !!this.resizeObserver,
            });

            this.teardownResizeHandling();

            // Note: We don't remove keyboard handlers as they're attached to window
            // and would affect other parts of the application.

            this.performancePanel = undefined;
            this.onResize = undefined;
            this.isSetup = false;

            const destroyEndTime = performance.now();

            logger.debug('Event manager destroyed', {
                destroyTime: destroyEndTime - destroyStartTime,
            });
        } catch (error) {
            logger.error('Error destroying event manager', error);
        }
    }
}
