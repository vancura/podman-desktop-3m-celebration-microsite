import { Application, Container, Text, TextStyle } from 'pixi.js';

import { Particles } from './components/Particles';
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
    private app: Application;
    private mainContainer: Container;
    private tilingBackground?: TilingBackground;
    private particles?: Particles;
    private performancePanel?: PerformancePanel;
    private themeToggle?: ThemeToggle;
    private currentThemeConfig: ThemeConfig;
    private resizeObserver?: ResizeObserver;
    private animationFrameId?: number;

    constructor() {
        this.currentThemeConfig = themeManager.getThemeConfig();
        this.app = new Application();
        this.mainContainer = new Container();
    }

    async initialize(): Promise<void> {
        try {
            logger.info('Initializing Podman Desktop 3M Celebration Microsite');

            await this.initializePixi();

            this.setupThemeManagement();

            await this.initializeAudio();
            await this.initializeTilingBackground();
            await this.createScene();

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

    private async createScene(): Promise<void> {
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

        const title = new Text({
            text: 'Podman Desktop\n3 Million Downloads!',
            style: titleStyle,
        });

        title.anchor.set(0.5);
        title.position.set(this.app.screen.width / 2, this.app.screen.height / 2 - 50);
        this.mainContainer.addChild(title);

        const subtitleStyle = new TextStyle({
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: 24,
            fill: this.currentThemeConfig.colors.text,
            align: 'center',
        });

        const subtitle = new Text({
            text: 'Thank you to our amazing community!',
            style: subtitleStyle,
        });

        subtitle.anchor.set(0.5);
        subtitle.position.set(this.app.screen.width / 2, this.app.screen.height / 2 + 50);
        this.mainContainer.addChild(subtitle);

        this.particles = new Particles(this.currentThemeConfig);
        this.particles.resize(this.app.screen.width, this.app.screen.height);
        this.mainContainer.addChild(this.particles);

        // logger.debug('Scene created');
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

        // logger.debug('UI components setup complete');
    }

    private setupEventHandlers(): void {
        this.setupResizeHandling();
        this.setupKeyboardHandlers();
        this.setupPerformanceMonitoring();

        // logger.debug('Event handlers setup complete');
    }

    private setupResizeHandling(): void {
        if (pixiConfig.canvas.resizeToWindow) {
            this.resizeObserver = new ResizeObserver(() => {
                this.handleResize();
            });

            this.resizeObserver.observe(document.body);
            this.handleResize();
        }
    }

    private handleResize(): void {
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

        this.app.renderer.resize(clampedWidth, clampedHeight);

        this.tilingBackground?.resize(clampedWidth, clampedHeight);
        this.particles?.resize(clampedWidth, clampedHeight);
        this.themeToggle?.positionInCorner(clampedWidth, clampedHeight, 'top-right');
        this.updateSceneLayout();

        // logger.debug('Application resized', { width: clampedWidth, height: clampedHeight });
    }

    private updateSceneLayout(): void {
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;

        this.mainContainer.children.forEach(child => {
            if (child instanceof Text && child.anchor.x === 0.5) {
                child.position.x = centerX;

                const isTitle = child.text.includes('3 Million Downloads');
                const isSubtitle = child.text.includes('Thank you to our amazing community');

                if (isTitle) {
                    child.position.y = centerY - 50;
                } else if (isSubtitle) {
                    child.position.y = centerY + 50;
                }
            }
        });
    }

    private setupKeyboardHandlers(): void {
        window.addEventListener('keydown', event => {
            switch (event.code) {
                case 'F1':
                    event.preventDefault();
                    this.performancePanel?.toggle();
                    break;

                case 'F2':
                    event.preventDefault();
                    soundManager.toggleMute();
                    break;

                case 'Escape':
                    (document.activeElement as HTMLElement)?.blur();
                    break;
            }
        });
    }

    private setupPerformanceMonitoring(): void {
        if (pixiConfig.performance.enableFPSCounter) {
            // logger.debug('Performance monitoring enabled');
        }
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
        this.particles?.updateAnimations();
    }

    private updateTheme(): void {
        this.app.renderer.background.color = this.currentThemeConfig.colors.background;

        this.tilingBackground?.updateTheme(this.currentThemeConfig);

        this.particles?.updateTheme(this.currentThemeConfig);
        this.performancePanel?.updateTheme(this.currentThemeConfig);
        this.themeToggle?.updateTheme(this.currentThemeConfig);
        this.mainContainer.children.forEach(child => {
            if (child instanceof Text) {
                const isTitle = child.text.includes('3 Million Downloads');
                const isSubtitle = child.text.includes('Thank you to our amazing community');

                if (child.style instanceof TextStyle) {
                    if (isTitle) {
                        child.style.fill = this.currentThemeConfig.colors.primary;
                        child.style.dropShadow = {
                            color: this.currentThemeConfig.colors.background,
                            alpha: 0.8,
                            blur: 4,
                            angle: Math.PI / 6,
                            distance: 6,
                        };
                    } else if (isSubtitle) {
                        child.style.fill = this.currentThemeConfig.colors.text;
                    }
                }
            }
        });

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

            this.resizeObserver?.disconnect();

            this.particles?.destroy();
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
