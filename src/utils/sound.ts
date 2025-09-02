import { sound } from '@pixi/sound';

import { logger } from './logger';

import type { Sound } from '@pixi/sound';

interface SoundConfig {
    volume: number;
    loop: boolean;
    autoPlay: boolean;
}

interface SoundAsset {
    name: string;
    url: string;
    config: Partial<SoundConfig>;
}

export class SoundManager {
    private sounds: Map<string, Sound> = new Map();
    private masterVolume = 0.7;
    private muted = false;
    private initialized = false;

    constructor() {
        // Don't initialize audio immediately - wait for user interaction
        this.setupUserInteractionHandler();
    }

    private setupUserInteractionHandler(): void {
        const initializeOnInteraction = async (): Promise<void> => {
            if (!this.initialized) {
                try {
                    // sound.init() is not a Promise in @pixi/sound, but handle it safely
                    sound.init();
                    this.initialized = true;
                    logger.info('SoundManager initialized after user interaction');

                    // Event listeners will auto-remove due to { once: true } option
                } catch (error) {
                    logger.warn('Failed to initialize sound system', error);
                }
            }
        };

        // Listen for any user interaction to initialize audio
        document.addEventListener(
            'click',
            () => {
                void initializeOnInteraction();
            },
            { once: true }
        );
        document.addEventListener(
            'keydown',
            () => {
                void initializeOnInteraction();
            },
            { once: true }
        );
        document.addEventListener(
            'touchstart',
            () => {
                void initializeOnInteraction();
            },
            { once: true }
        );

        logger.info('SoundManager setup - waiting for user interaction');
    }

    async loadSound(name: string, url: string, config: Partial<SoundConfig> = {}): Promise<void> {
        if (!this.initialized) {
            logger.warn('Sound system not initialized, skipping sound load');
            return;
        }

        try {
            const soundConfig: SoundConfig = {
                volume: this.masterVolume,
                loop: false,
                autoPlay: false,
                ...config,
            };

            const loadedSound = await new Promise<Sound>((resolve, reject) => {
                sound.add(name, {
                    url,
                    volume: soundConfig.volume,
                    loop: soundConfig.loop,
                    autoPlay: soundConfig.autoPlay,
                    loaded: (err, soundInstance) => {
                        if (err) {
                            reject(err);
                        } else if (soundInstance) {
                            resolve(soundInstance);
                        } else {
                            reject(new Error('Sound instance is null'));
                        }
                    },
                });
            });

            this.sounds.set(name, loadedSound);
            logger.debug(`Sound loaded: ${name}`, { url, config: soundConfig });
        } catch (error) {
            logger.error(`Failed to load sound: ${name}`, { error, url });
        }
    }

    async loadSounds(assets: SoundAsset[]): Promise<void> {
        const loadPromises = assets.map(asset =>
            this.loadSound(asset.name, asset.url, asset.config)
        );

        try {
            await Promise.all(loadPromises);
            logger.info(`Loaded ${assets.length} sounds`);
        } catch (error) {
            logger.error('Failed to load some sounds', error);
        }
    }

    play(name: string, options: { volume?: number; loop?: boolean } = {}): void {
        if (!this.initialized || this.muted) {
            return;
        }

        const soundInstance = this.sounds.get(name);
        if (!soundInstance) {
            logger.warn(`Sound not found: ${name}`);
            return;
        }

        try {
            const playOptions = {
                volume: (options.volume ?? 1) * this.masterVolume,
                loop: options.loop ?? false,
            };

            // Play sound (result might be Promise<IMediaInstance> or IMediaInstance)
            const playResult = soundInstance.play(playOptions);
            // Check if it's a Promise by looking for 'then' method
            if (playResult && typeof playResult === 'object' && 'then' in playResult) {
                void (playResult as Promise<unknown>).catch((error: Error) => {
                    logger.error(`Failed to play sound: ${name}`, error);
                });
            }
            logger.debug(`Playing sound: ${name}`, playOptions);
        } catch (error) {
            logger.error(`Failed to play sound: ${name}`, error);
        }
    }

    stop(name: string): void {
        const soundInstance = this.sounds.get(name);
        if (soundInstance) {
            soundInstance.stop();
            logger.debug(`Stopped sound: ${name}`);
        }
    }

    stopAll(): void {
        sound.stopAll();
        logger.debug('Stopped all sounds');
    }

    pause(name: string): void {
        const soundInstance = this.sounds.get(name);
        if (soundInstance) {
            soundInstance.pause();
            logger.debug(`Paused sound: ${name}`);
        }
    }

    resume(name: string): void {
        const soundInstance = this.sounds.get(name);
        if (soundInstance) {
            soundInstance.resume();
            logger.debug(`Resumed sound: ${name}`);
        }
    }

    setMasterVolume(volume: number): void {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        sound.volumeAll = this.masterVolume;
        logger.info(`Master volume set to: ${this.masterVolume}`);
    }

    getMasterVolume(): number {
        return this.masterVolume;
    }

    mute(): void {
        this.muted = true;
        sound.muteAll();
        logger.info('Audio muted');
    }

    unmute(): void {
        this.muted = false;
        sound.unmuteAll();
        logger.info('Audio unmuted');
    }

    toggleMute(): void {
        if (this.muted) {
            this.unmute();
        } else {
            this.mute();
        }
    }

    isMuted(): boolean {
        return this.muted;
    }

    isLoaded(name: string): boolean {
        return this.sounds.has(name);
    }

    unload(name: string): void {
        const soundInstance = this.sounds.get(name);
        if (soundInstance) {
            soundInstance.destroy();
            this.sounds.delete(name);
            sound.remove(name);
            logger.debug(`Unloaded sound: ${name}`);
        }
    }

    unloadAll(): void {
        this.sounds.forEach((_, name) => {
            this.unload(name);
        });
        logger.info('Unloaded all sounds');
    }

    // Check if a sound file exists
    private async checkSoundExists(url: string): Promise<boolean> {
        try {
            const response = await fetch(url, { method: 'HEAD' });
            return response.ok;
        } catch {
            return false;
        }
    }

    // Preload common sounds for the celebration microsite
    async preloadCelebrationSounds(): Promise<void> {
        // Only attempt to load if initialized
        if (!this.initialized) {
            logger.info('Audio not initialized yet, sounds will be loaded after user interaction');
            return;
        }

        const celebrationSounds: SoundAsset[] = [
            {
                name: 'celebration',
                url: '/assets/sounds/celebration.mp3',
                config: { volume: 0.8, loop: false },
            },
            {
                name: 'click',
                url: '/assets/sounds/click.mp3',
                config: { volume: 0.5, loop: false },
            },
            {
                name: 'hover',
                url: '/assets/sounds/hover.mp3',
                config: { volume: 0.3, loop: false },
            },
            {
                name: 'success',
                url: '/assets/sounds/success.mp3',
                config: { volume: 0.6, loop: false },
            },
            {
                name: 'ambient',
                url: '/assets/sounds/ambient.mp3',
                config: { volume: 0.4, loop: true },
            },
        ];

        // Filter out sounds that don't exist
        const existingSounds: SoundAsset[] = [];
        for (const soundAsset of celebrationSounds) {
            const exists = await this.checkSoundExists(soundAsset.url);
            if (exists) {
                existingSounds.push(soundAsset);
            } else {
                logger.info(
                    `Sound file not found, skipping: ${soundAsset.name} (${soundAsset.url})`
                );
            }
        }

        if (existingSounds.length > 0) {
            await this.loadSounds(existingSounds);
        } else {
            logger.info('No sound assets found, running in silent mode');
        }
    }

    destroy(): void {
        this.stopAll();
        this.unloadAll();
        logger.info('SoundManager destroyed');
    }
}

// Global sound manager instance
export const soundManager = new SoundManager();
