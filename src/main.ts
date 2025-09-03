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

            // Initialize Pixi.js application
            await this.initializePixi();

            // Set up theme management
            this.setupThemeManagement();

            // Initialize audio
            await this.initializeAudio();

            // Initialize and add tiling background (behind all elements)
            await this.initializeTilingBackground();

            // Create the main scene
            await this.createScene();

            // Set up UI components
            this.setupUI();

            // Set up event handlers
            this.setupEventHandlers();

            // Start the game loop
            this.startGameLoop();

            // Hide loading indicator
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
            // Get optimized application options
            const appOptions = getApplicationOptions();
            appOptions.canvas = canvas;

            // Initialize the application
            await this.app.init(appOptions);

            // Set background color based on theme
            this.app.renderer.background.color = this.currentThemeConfig.colors.background;

            // Add main container to stage
            this.app.stage.addChild(this.mainContainer);

            logger.info('Pixi.js application initialized', {
                renderer: this.app.renderer.type,
                resolution: this.app.renderer.resolution,
                width: this.app.screen.width,
                height: this.app.screen.height,
            });
        } catch (error) {
            logger.error('Failed to initialize Pixi.js', error);

            // Try fallback initialization with minimal options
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
        // Subscribe to theme changes
        themeManager.subscribe(themeConfig => {
            this.currentThemeConfig = themeConfig;
            this.updateTheme();
        });

        logger.debug('Theme management setup complete');
    }

    private async initializeAudio(): Promise<void> {
        if (pixiConfig.audio.enabled) {
            try {
                // Don't preload sounds immediately - wait for user interaction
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

            // Initialize the background component
            await this.tilingBackground.initialize();

            /*
            logger.debug('Adding tiling background to main container', {
                containerChildrenBefore: this.mainContainer.children.length,
                insertIndex: 0,
            });
            */

            // Add to main container first (behind all other elements)
            this.mainContainer.addChildAt(this.tilingBackground, 0);

            /*
            logger.debug('Setting initial background size', {
                targetWidth: this.app.screen.width,
                targetHeight: this.app.screen.height,
            });
            */

            // Set initial size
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
            // Continue without background - the app should still work
        }
    }

    private async createScene(): Promise<void> {
        // Create a simple celebration scene for now
        // This will be expanded with the actual microsite content

        // Main title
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

        // Subtitle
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

        // Add celebratory particles
        this.particles = new Particles(this.currentThemeConfig);
        this.particles.resize(this.app.screen.width, this.app.screen.height);
        this.mainContainer.addChild(this.particles);

        logger.debug('Scene created');
    }

    private setupUI(): void {
        // Create performance panel if enabled
        if (pixiConfig.performance.enablePerformancePanel) {
            this.performancePanel = new PerformancePanel(this.currentThemeConfig);
            this.app.stage.addChild(this.performancePanel);
        }

        // Create theme toggle if enabled
        if (pixiConfig.theme.enableThemeOverride) {
            this.themeToggle = new ThemeToggle(this.currentThemeConfig);
            this.themeToggle.positionInCorner(
                this.app.screen.width,
                this.app.screen.height,
                'top-right'
            );
            this.app.stage.addChild(this.themeToggle);
        }

        logger.debug('UI components setup complete');
    }

    private setupEventHandlers(): void {
        // Set up resize handling
        this.setupResizeHandling();

        // Keyboard shortcuts
        this.setupKeyboardHandlers();

        // Performance monitoring
        this.setupPerformanceMonitoring();

        logger.debug('Event handlers setup complete');
    }

    private setupResizeHandling(): void {
        if (pixiConfig.canvas.resizeToWindow) {
            this.resizeObserver = new ResizeObserver(() => {
                this.handleResize();
            });

            this.resizeObserver.observe(document.body);

            // Initial resize
            this.handleResize();
        }
    }

    private handleResize(): void {
        const width = window.innerWidth;
        const height = window.innerHeight;

        // Clamp to min/max dimensions
        const clampedWidth = Math.max(
            pixiConfig.canvas.minWidth,
            Math.min(pixiConfig.canvas.maxWidth, width)
        );
        const clampedHeight = Math.max(
            pixiConfig.canvas.minHeight,
            Math.min(pixiConfig.canvas.maxHeight, height)
        );

        this.app.renderer.resize(clampedWidth, clampedHeight);

        // Update component sizes
        this.tilingBackground?.resize(clampedWidth, clampedHeight);
        this.particles?.resize(clampedWidth, clampedHeight);

        // Update UI component positions
        this.themeToggle?.positionInCorner(clampedWidth, clampedHeight, 'top-right');

        // Update scene elements positions
        this.updateSceneLayout();

        logger.debug('Application resized', { width: clampedWidth, height: clampedHeight });
    }

    private updateSceneLayout(): void {
        // Reposition scene elements for new canvas size
        const centerX = this.app.screen.width / 2;
        const centerY = this.app.screen.height / 2;

        this.mainContainer.children.forEach(child => {
            if (child instanceof Text && child.anchor.x === 0.5) {
                child.position.x = centerX;

                // Check if this is the title or subtitle based on their initial Y offset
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
                    // Focus management for accessibility
                    (document.activeElement as HTMLElement)?.blur();
                    break;
            }
        });
    }

    private setupPerformanceMonitoring(): void {
        if (pixiConfig.performance.enableFPSCounter) {
            // Performance monitoring is handled in the game loop
            logger.debug('Performance monitoring enabled');
        }
    }

    private startGameLoop(): void {
        const gameLoop = (): void => {
            performanceMonitor.startFrame();

            performanceMonitor.startUpdate();
            this.update();
            performanceMonitor.endUpdate();

            performanceMonitor.startRender();
            // Rendering is handled automatically by Pixi.js
            performanceMonitor.endRender();

            performanceMonitor.endFrame();

            this.animationFrameId = requestAnimationFrame(gameLoop);
        };

        gameLoop();
        logger.debug('Game loop started');
    }

    private update(): void {
        this.particles?.updateAnimations();
    }

    private updateTheme(): void {
        // Update renderer background
        this.app.renderer.background.color = this.currentThemeConfig.colors.background;

        // Update tiling background
        this.tilingBackground?.updateTheme(this.currentThemeConfig);

        // Update UI components
        this.particles?.updateTheme(this.currentThemeConfig);
        this.performancePanel?.updateTheme(this.currentThemeConfig);
        this.themeToggle?.updateTheme(this.currentThemeConfig);

        // Update scene elements with proper theme colors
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

        logger.debug('Theme updated', { theme: this.currentThemeConfig.theme });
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
            // Cancel animation frame
            if (this.animationFrameId) {
                cancelAnimationFrame(this.animationFrameId);
            }

            // Cleanup resize observer
            this.resizeObserver?.disconnect();

            // Cleanup UI components first
            this.particles?.destroy();
            this.performancePanel?.destroy();
            this.themeToggle?.destroy();
            this.tilingBackground?.destroy();

            // Clear main container
            this.mainContainer.removeChildren();

            // Cleanup managers
            themeManager.destroy();
            soundManager.destroy();

            // Destroy Pixi application with more careful cleanup
            if (this.app && this.app.renderer) {
                this.app.stage.removeChildren();
                this.app.destroy(false, { children: false, texture: false });
            }

            logger.info('Application destroyed');
        } catch (error) {
            // Suppress cleanup errors during page unload
            console.warn('Error during cleanup (safe to ignore):', error);
        }
    }
}

// Initialize the application
const app = new PodmanCelebrationApp();

// Start the application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        void app.initialize();
    });
} else {
    void app.initialize();
}

// Handle page unload - use a more lenient approach
window.addEventListener('beforeunload', () => {
    try {
        app.destroy();
    } catch {
        // Ignore cleanup errors during page unload
    }
});

// Export for debugging in development
if (process.env.NODE_ENV === 'development') {
    const windowWithDebug = window as WindowWithDebug;
    windowWithDebug.app = app;
    windowWithDebug.logger = logger;
    windowWithDebug.themeManager = themeManager;
    windowWithDebug.soundManager = soundManager;
}
