import { Assets, Container, type Texture, TilingSprite } from 'pixi.js';

import { logger } from '../utils/logger';

import type { ThemeConfig } from '../types/theme';

/**
 * TilingBackground component that renders a repeating background pattern
 * behind all other game elements. Optimized for pixel-perfect display
 * and efficient rendering performance.
 */
export class TilingBackground extends Container {
    private tilingSprite: TilingSprite | null = null;
    private texture: Texture | null = null;
    private readonly assetPath = '/assets/sprites/bg-tile.png';
    private isInitialized = false;

    constructor(private themeConfig: ThemeConfig) {
        super();

        // Set sorting to ensure this renders behind all other elements.
        this.sortableChildren = false;
        this.zIndex = -1000;

        /*
        logger.debug('TilingBackground constructor called', {
            theme: themeConfig.theme,
            zIndex: this.zIndex,
            assetPath: this.assetPath,
        });
        */
    }

    /**
     * Initialize the tiling background by loading the texture and creating the sprite.
     */
    async initialize(): Promise<void> {
        const initStartTime = performance.now();

        logger.info('Starting tiling background initialization', {
            assetPath: this.assetPath,
            timestamp: initStartTime,
        });

        try {
            this.texture = await Assets.load(this.assetPath);

            /*
            const loadEndTime = performance.now();

            logger.debug('Texture asset loaded', {
                loadTime: loadEndTime - initStartTime,
                assetPath: this.assetPath,
            });
            */

            if (!this.texture) {
                const errorMsg = `Failed to load background texture from ${this.assetPath}`;

                logger.error(errorMsg, {
                    assetPath: this.assetPath,
                    textureIsNull: this.texture === null,
                });

                throw new Error(errorMsg);
            }

            /*
            logger.debug('Configuring texture properties for pixel-perfect tiling', {
                originalWidth: this.texture.width,
                originalHeight: this.texture.height,
                textureLabel: this.texture.label,
                sourceWidth: this.texture.source.width,
                sourceHeight: this.texture.source.height,
            });
            */

            this.texture.source.scaleMode = 'nearest';
            this.texture.source.wrapMode = 'repeat';
            this.texture.source.alphaMode = 'premultiply-alpha-on-upload';

            /*
            logger.debug('Texture properties configured', {
                scaleMode: this.texture.source.scaleMode,
                wrapMode: this.texture.source.wrapMode,
                alphaMode: this.texture.source.alphaMode,
            });
            */

            // logger.debug('Creating TilingSprite instance');

            this.tilingSprite = new TilingSprite({
                texture: this.texture,
                width: 0, // will be set in resize method
                height: 0, // will be set in resize method
            });

            this.tilingSprite.anchor.set(0, 0);
            this.tilingSprite.position.set(0, 0);

            this.tilingSprite.roundPixels = true;
            this.tilingSprite.texture.source.scaleMode = 'nearest';

            this.tilingSprite.x = Math.round(this.tilingSprite.x);
            this.tilingSprite.y = Math.round(this.tilingSprite.y);

            /*
            logger.debug('TilingSprite configured', {
                roundPixels: this.tilingSprite.roundPixels,
                anchorX: this.tilingSprite.anchor.x,
                anchorY: this.tilingSprite.anchor.y,
                positionX: this.tilingSprite.x,
                positionY: this.tilingSprite.y,
            });
            */

            this.updateTheme(this.themeConfig);

            this.addChild(this.tilingSprite);

            this.isInitialized = true;

            const initEndTime = performance.now();

            logger.info('Tiling background initialized successfully', {
                textureWidth: this.texture.width,
                textureHeight: this.texture.height,
                assetPath: this.assetPath,
                totalInitTime: initEndTime - initStartTime,
                containsChildren: this.children.length,
                isInitialized: this.isInitialized,
            });
        } catch (error) {
            const initEndTime = performance.now();

            logger.error('Failed to initialize tiling background', {
                error,
                assetPath: this.assetPath,
                initTime: initEndTime - initStartTime,
                textureLoaded: this.texture !== null,
            });

            this.createFallbackBackground();
        }
    }

    /**
     * Create a simple fallback background if texture loading fails.
     */
    private createFallbackBackground(): void {
        logger.warn('Creating fallback background due to texture loading failure', {
            hadTilingSprite: this.tilingSprite !== null,
            childrenCount: this.children.length,
        });

        if (this.tilingSprite) {
            // logger.debug('Removing failed tiling sprite');

            this.removeChild(this.tilingSprite);
            this.tilingSprite = null;
        }

        // Note: We'll just rely on the renderer's background color as fallback
        // since creating a Graphics object here would be redundant with the renderer background.
        this.isInitialized = true;

        logger.info('Fallback background created', {
            isInitialized: this.isInitialized,
            childrenCount: this.children.length,
        });
    }

    /**
     * Resize the tiling background to fill the specified dimensions
     * Call this when the application screen size changes
     */
    resize(width: number, height: number): void {
        // const resizeStartTime = performance.now();
        /*
        logger.debug('Tiling background resize requested', {
            requestedWidth: width,
            requestedHeight: height,
            isInitialized: this.isInitialized,
            hasTilingSprite: this.tilingSprite !== null,
        });
        */

        if (this.isInitialized && this.tilingSprite) {
            const pixelPerfectWidth = Math.round(width);
            const pixelPerfectHeight = Math.round(height);

            /*
            logger.debug('Applying pixel-perfect dimensions', {
                originalWidth: width,
                originalHeight: height,
                pixelPerfectWidth,
                pixelPerfectHeight,
                widthAdjustment: pixelPerfectWidth - width,
                heightAdjustment: pixelPerfectHeight - height,
            });
            */

            /*
            const previousWidth = this.tilingSprite.width;
            const previousHeight = this.tilingSprite.height;
            */

            this.tilingSprite.width = pixelPerfectWidth;
            this.tilingSprite.height = pixelPerfectHeight;
            this.tilingSprite.tilePosition.set(0, 0);
            this.tilingSprite.x = Math.round(this.tilingSprite.x);
            this.tilingSprite.y = Math.round(this.tilingSprite.y);

            /*
            const resizeEndTime = performance.now();
            logger.info('Tiling background resized successfully', {
                width: pixelPerfectWidth,
                height: pixelPerfectHeight,
                previousWidth,
                previousHeight,
                resizeTime: resizeEndTime - resizeStartTime,
                tilePositionX: this.tilingSprite.tilePosition.x,
                tilePositionY: this.tilingSprite.tilePosition.y,
            });
            */
        } else {
            logger.warn('Resize skipped - component not ready', {
                isInitialized: this.isInitialized,
                hasTilingSprite: this.tilingSprite !== null,
            });
        }
    }

    /**
     * Update the background appearance based on theme changes.
     */
    updateTheme(themeConfig: ThemeConfig): void {
        /*
        logger.debug('Theme update requested for tiling background', {
            previousTheme: this.themeConfig.theme,
            newTheme: themeConfig.theme,
            hasTilingSprite: this.tilingSprite !== null,
        });
        */
        this.themeConfig = themeConfig;

        let previousTint: number | undefined;
        let previousAlpha: number | undefined;

        if (this.tilingSprite) {
            previousTint = this.tilingSprite.tint;
            previousAlpha = this.tilingSprite.alpha;

            // Optional: Apply subtle tinting based on theme
            // For most backgrounds, you'll want to keep this neutral.
            this.tilingSprite.tint = 0xffffff; // keep original colors

            // You can add theme-based effects here if needed:
            // - Darker tint for dark themes
            // - Adjust alpha based on theme
            // - Different blend modes

            logger.info('Tiling background theme updated successfully', {
                theme: themeConfig.theme,
                previousTint,
                newTint: this.tilingSprite.tint,
                previousAlpha,
                newAlpha: this.tilingSprite.alpha,
            });
        } else {
            logger.warn('Theme update skipped - no tiling sprite available');
        }
    }

    /**
     * Get texture information for debugging.
     */
    getTextureInfo(): { width: number; height: number; loaded: boolean } | null {
        // logger.debug('Texture info requested');

        let textureInfo: { width: number; height: number; loaded: boolean } | null = null;

        if (this.texture) {
            textureInfo = {
                width: this.texture.width,
                height: this.texture.height,
                loaded: !this.texture.destroyed,
            };

            /*
            logger.debug('Texture info retrieved', {
                ...textureInfo,
                sourceWidth: this.texture.source.width,
                sourceHeight: this.texture.source.height,
                label: this.texture.label,
            });
            */
        } else {
            logger.warn('Cannot provide texture info - texture not available');
        }

        return textureInfo;
    }

    /**
     * Clean up resources when the background is no longer needed.
     */
    destroy(): void {
        const destroyStartTime = performance.now();

        logger.info('Starting tiling background destruction', {
            isInitialized: this.isInitialized,
            hasTilingSprite: this.tilingSprite !== null,
            hasTexture: this.texture !== null,
            childrenCount: this.children.length,
        });

        if (this.tilingSprite) {
            /*
            logger.debug('Destroying tiling sprite', {
                spriteWidth: this.tilingSprite.width,
                spriteHeight: this.tilingSprite.height,
            });
            */

            this.tilingSprite.destroy();
            this.tilingSprite = null;
        }

        if (this.texture) {
            /*
            logger.debug('Releasing texture reference', {
                textureWidth: this.texture.width,
                textureHeight: this.texture.height,
                textureLabel: this.texture.label,
            });
            */

            this.texture = null;
        }

        super.destroy({ children: true, texture: false });

        const destroyEndTime = performance.now();

        logger.info('Tiling background destroyed successfully', {
            destroyTime: destroyEndTime - destroyStartTime,
            finalChildrenCount: this.children.length,
        });
    }
}
