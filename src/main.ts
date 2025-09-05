import { Application, Container } from 'pixi.js';

import { CelebrationScene } from './components/CelebrationScene';
import { EventManager } from './components/EventManager';
import { LayoutManager } from './components/LayoutManager';
import { PerformancePanel } from './components/PerformancePanel';
import { ThemeToggle } from './components/ThemeToggle';
import { TilingBackground } from './components/TilingBackground';
import { getApplicationOptions, pixiConfig } from './config/pixi';
import { logger } from './utils/logger';
import { performanceMonitor } from './utils/performance';
import { soundManager } from './utils/sound';
import { themeManager } from './utils/theme';

import type { ThemeConfig } from './types/theme';

interface WindowWithDebug extends Window {
    app?: PodmanCelebrationApp;
    logger?: unknown;
    themeManager?: unknown;
    soundManager?: unknown;
}

class PodmanCelebrationApp {
    private readonly app: Application;
    private readonly mainContainer: Container;

    private tilingBackground?: TilingBackground;
    private celebrationScene?: CelebrationScene;
    private performancePanel?: PerformancePanel;
    private themeToggle?: ThemeToggle;
    private eventManager?: EventManager;
    private layoutManager?: LayoutManager;
    private currentThemeConfig: ThemeConfig;
    private animationFrameId?: number;

    constructor() {
        this.currentThemeConfig = themeManager.getThemeConfig();
        this.app = new Application();
        this.mainContainer = new Container();
    }

    async initialize(): Promise<void> {
        try {
            // eslint-disable-next-line no-console
            console.clear();

            logger.info('Initializing Podman Desktop 3M Celebration Microsite');

            await this.initializePixi();

            this.setupThemeManagement();
            this.setupLayoutManager();

            await this.initializeAudio();
            await this.initializeTilingBackground();
            await this.initializeCelebrationScene();

            this.setupUI();
            this.setupEventHandlers();
            this.startGameLoop();
            this.hideLoadingIndicator();

            logger.info('Application initialized successfully');
        } catch (error) {
            logger.error('Failed to initialize application', error);

            this.showError('Failed to load the celebration experience. Please refresh the page.');
        }
    }

    private async initializePixi(): Promise<void> {
        const canvas = document.getElementById('pixi-canvas') as HTMLCanvasElement;

        if (!canvas) {
            throw new Error('Canvas element not found');
        }

        try {
            const appOptions = getApplicationOptions();
            appOptions.canvas = canvas;

            await this.app.init(appOptions);

            this.app.renderer.background.color = this.currentThemeConfig.colors.background;
            this.app.stage.addChild(this.mainContainer);

            logger.info('Pixi.js application initialized', {
                renderer: this.app.renderer.type,
                resolution: this.app.renderer.resolution,
                width: this.app.screen.width,
                height: this.app.screen.height,
            });
        } catch (error) {
            logger.error('Failed to initialize Pixi.js', error);

            // Try fallback initialization with minimal options.
            try {
                logger.info('Attempting fallback Pixi.js initialization');

                const fallbackOptions = {
                    canvas,
                    preference: 'webgl' as const,
                    antialias: false,
                    resolution: 1,
                    autoDensity: false,
                };

                await this.app.init(fallbackOptions);

                this.app.renderer.background.color = this.currentThemeConfig.colors.background;
                this.app.stage.addChild(this.mainContainer);

                logger.info('Pixi.js fallback initialization successful');
            } catch (fallbackError) {
                logger.error('Fallback Pixi.js initialization also failed', fallbackError);

                throw new Error('Failed to initialize graphics engine');
            }
        }
    }

    private setupThemeManagement(): void {
        themeManager.subscribe(themeConfig => {
            this.currentThemeConfig = themeConfig;

            this.updateTheme();
        });

        // logger.debug('Theme management setup complete');
    }

    private setupLayoutManager(): void {
        this.layoutManager = new LayoutManager(this.app);

        // logger.debug('Layout manager setup complete');
    }

    private async initializeAudio(): Promise<void> {
        if (pixiConfig.audio.enabled) {
            try {
                // Don't preload sounds immediately - wait for user interaction.
                soundManager.setMasterVolume(pixiConfig.audio.volume);

                logger.info('Audio system configured');
            } catch (error) {
                logger.warn('Audio configuration failed, continuing without sound', error);
            }
        }
    }

    private async initializeTilingBackground(): Promise<void> {
        const bgInitStartTime = performance.now();

        logger.info('Starting tiling background initialization in main app', {
            screenWidth: this.app.screen.width,
            screenHeight: this.app.screen.height,
            theme: this.currentThemeConfig.theme,
        });

        try {
            this.tilingBackground = new TilingBackground(this.currentThemeConfig);

            // logger.debug('TilingBackground instance created, starting initialization');

            await this.tilingBackground.initialize();

            /*
            logger.debug('Adding tiling background to main container', {
                containerChildrenBefore: this.mainContainer.children.length,
                insertIndex: 0,
            });
            */

            this.mainContainer.addChildAt(this.tilingBackground, 0);

            /*
            logger.debug('Setting initial background size', {
                targetWidth: this.app.screen.width,
                targetHeight: this.app.screen.height,
            });
            */

            this.tilingBackground.resize(this.app.screen.width, this.app.screen.height);

            const bgInitEndTime = performance.now();

            logger.info('Tiling background successfully initialized and added to scene', {
                totalInitTime: bgInitEndTime - bgInitStartTime,
                containerChildrenAfter: this.mainContainer.children.length,
                backgroundZIndex: this.tilingBackground.zIndex,
                textureInfo: this.tilingBackground.getTextureInfo(),
            });
        } catch (error) {
            const bgInitEndTime = performance.now();

            logger.error('Failed to initialize tiling background', {
                error,
                initTime: bgInitEndTime - bgInitStartTime,
                screenDimensions: { width: this.app.screen.width, height: this.app.screen.height },
                theme: this.currentThemeConfig.theme,
            });
        }
    }

    private async initializeCelebrationScene(): Promise<void> {
        this.celebrationScene = new CelebrationScene(this.currentThemeConfig);

        await this.celebrationScene.initialize(this.app.screen.width, this.app.screen.height);

        this.mainContainer.addChild(this.celebrationScene);

        this.layoutManager?.updateComponent('celebrationScene', this.celebrationScene);

        // logger.debug('Celebration scene initialized and registered');
    }

    private setupUI(): void {
        if (pixiConfig.performance.enablePerformancePanel) {
            // Show performance panel by default in development mode.
            const showByDefault = process.env.NODE_ENV === 'development';

            this.performancePanel = new PerformancePanel(this.currentThemeConfig, showByDefault);
            this.app.stage.addChild(this.performancePanel);
        }

        if (pixiConfig.theme.enableThemeOverride) {
            this.themeToggle = new ThemeToggle(this.currentThemeConfig);

            this.themeToggle.positionInCorner(
                this.app.screen.width,
                this.app.screen.height,
                'top-right'
            );

            this.app.stage.addChild(this.themeToggle);
        }

        if (this.layoutManager) {
            const components: Parameters<typeof this.layoutManager.setComponents>[0] = {};

            if (this.tilingBackground) {
                components.tilingBackground = this.tilingBackground;
            }

            if (this.celebrationScene) {
                components.celebrationScene = this.celebrationScene;
            }

            if (this.performancePanel) {
                components.performancePanel = this.performancePanel;
            }

            if (this.themeToggle) {
                components.themeToggle = this.themeToggle;
            }

            this.layoutManager.setComponents(components);
        }

        // logger.debug('UI components setup complete');
    }

    private setupEventHandlers(): void {
        const config: ConstructorParameters<typeof EventManager>[0] = {
            onResize: (width: number, height: number): void => this.handleResize(width, height),

            enableResize: pixiConfig.canvas.resizeToWindow,
        };

        if (this.performancePanel) {
            config.performancePanel = this.performancePanel;
        }

        this.eventManager = new EventManager(config);
        this.eventManager.setup();

        // logger.debug('Event handlers setup complete');
    }

    private handleResize(width: number, height: number): void {
        this.layoutManager?.handleResize(width, height);

        // logger.debug('Application resized via layout manager', { width, height });
    }

    private startGameLoop(): void {
        const gameLoop = (): void => {
            performanceMonitor.startFrame();

            performanceMonitor.startUpdate();

            this.update();

            performanceMonitor.endUpdate();

            performanceMonitor.startRender();
            performanceMonitor.endRender();

            performanceMonitor.endFrame();

            this.animationFrameId = requestAnimationFrame(gameLoop);
        };

        gameLoop();

        // logger.debug('Game loop started');
    }

    private update(): void {
        this.celebrationScene?.updateAnimations();
    }

    private updateTheme(): void {
        this.app.renderer.background.color = this.currentThemeConfig.colors.background;

        this.tilingBackground?.updateTheme(this.currentThemeConfig);
        this.celebrationScene?.updateTheme(this.currentThemeConfig);
        this.performancePanel?.updateTheme(this.currentThemeConfig);
        this.themeToggle?.updateTheme(this.currentThemeConfig);

        // logger.debug('Theme updated', { theme: this.currentThemeConfig.theme });
    }

    private hideLoadingIndicator(): void {
        const loadingElement = document.getElementById('loading');

        if (loadingElement) {
            loadingElement.style.display = 'none';
        }
    }

    private showError(message: string): void {
        const loadingElement = document.getElementById('loading');

        if (loadingElement) {
            loadingElement.textContent = message;
            loadingElement.style.color = '#ef4444';
        }
    }

    destroy(): void {
        try {
            if (this.animationFrameId) {
                cancelAnimationFrame(this.animationFrameId);
            }

            this.eventManager?.destroy();
            this.layoutManager?.destroy();
            this.celebrationScene?.destroy();
            this.performancePanel?.destroy();
            this.themeToggle?.destroy();
            this.tilingBackground?.destroy();

            this.mainContainer.removeChildren();

            themeManager.destroy();
            soundManager.destroy();

            if (this.app && this.app.renderer) {
                this.app.stage.removeChildren();
                this.app.destroy(false, { children: false, texture: false });
            }

            logger.info('Application destroyed');
        } catch (error) {
            console.warn('Error during cleanup (safe to ignore):', error);
        }
    }
}

const app = new PodmanCelebrationApp();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        void app.initialize();
    });
} else {
    void app.initialize();
}

window.addEventListener('beforeunload', () => {
    try {
        app.destroy();
    } catch {
        // Ignore cleanup errors during page unload.
    }
});

if (process.env.NODE_ENV === 'development') {
    const windowWithDebug = window as WindowWithDebug;

    windowWithDebug.app = app;
    windowWithDebug.logger = logger;
    windowWithDebug.themeManager = themeManager;
    windowWithDebug.soundManager = soundManager;
}
