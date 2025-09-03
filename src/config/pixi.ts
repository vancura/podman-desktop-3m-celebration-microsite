import type { ApplicationOptions } from 'pixi.js';

export interface PixiConfig {
    application: Partial<ApplicationOptions>;

    canvas: {
        resizeToWindow: boolean;
        maintainAspectRatio: boolean;
        minWidth: number;
        minHeight: number;
        maxWidth: number;
        maxHeight: number;
    };

    rendering: {
        antialias: boolean;
        transparent: boolean;
        resolution: number;
        autoDensity: boolean;
        powerPreference: 'high-performance' | 'low-power';
    };

    performance: {
        targetFPS: number;
        enableFPSCounter: boolean;
        enablePerformancePanel: boolean;
    };

    textures: {
        scaleMode: 'linear' | 'nearest';
        wrapMode: 'clamp-to-edge' | 'repeat' | 'mirrored-repeat';
        mipmap: boolean;
    };

    theme: {
        enableThemeDetection: boolean;
        enableThemeOverride: boolean;
        defaultTheme: 'light' | 'dark' | 'system';
    };

    audio: {
        enabled: boolean;
        volume: number;
        enableSpatialAudio: boolean;
    };

    debug: {
        enabled: boolean;
        showBounds: boolean;
        logPerformance: boolean;
    };
}

const getOptimalResolution = (): number => {
    // Detect retina/HiDPI displays.
    const devicePixelRatio = window.devicePixelRatio || 1;

    let resolution: number;

    // Cap resolution for performance while maintaining sharpness.
    if (devicePixelRatio >= 2) {
        resolution = Math.min(devicePixelRatio, 2);
    } else {
        resolution = 1;
    }

    return resolution;
};

const getPreferredPowerProfile = (): 'high-performance' | 'low-power' => {
    // Check if device is mobile.
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
    );

    return isMobile ? 'low-power' : 'high-performance';
};

export const pixiConfig: PixiConfig = {
    application: {
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: 0x000000,
        resizeTo: window,
        hello: process.env.NODE_ENV === 'development',
    },

    canvas: {
        resizeToWindow: true,
        maintainAspectRatio: false,
        minWidth: 320,
        minHeight: 240,
        maxWidth: 3840,
        maxHeight: 2160,
    },

    rendering: {
        antialias: true,
        transparent: false,
        resolution: getOptimalResolution(),
        autoDensity: true,
        powerPreference: getPreferredPowerProfile(),
    },

    performance: {
        targetFPS: 60,
        enableFPSCounter: process.env.NODE_ENV === 'development',
        enablePerformancePanel: process.env.NODE_ENV === 'development',
    },

    textures: {
        scaleMode: 'nearest',
        wrapMode: 'repeat',
        mipmap: false,
    },

    theme: {
        enableThemeDetection: true,
        enableThemeOverride: true,
        defaultTheme: 'system',
    },

    audio: {
        enabled: true,
        volume: 0.7,
        enableSpatialAudio: false,
    },

    debug: {
        enabled: process.env.NODE_ENV === 'development',
        showBounds: false,
        logPerformance: process.env.NODE_ENV === 'development',
    },
};

const detectWebGPUSupport = (): boolean => {
    // Check for WebGPU support without complex typing
    const nav = navigator as Navigator & {
        gpu?: {
            requestAdapter?: (options?: unknown) => Promise<unknown>;
        };
    };

    return !!nav.gpu?.requestAdapter;
};

export const getApplicationOptions = (): Partial<ApplicationOptions> => {
    const baseOptions: Partial<ApplicationOptions> = {
        ...pixiConfig.application,
        antialias: pixiConfig.rendering.antialias,
        backgroundAlpha: pixiConfig.rendering.transparent ? 0 : 1,
        resolution: pixiConfig.rendering.resolution,
        autoDensity: pixiConfig.rendering.autoDensity,
        roundPixels: true,
    };

    // Prefer WebGPU when available, fall back to WebGL.
    const hasWebGPU = detectWebGPUSupport();

    return {
        ...baseOptions,
        preference: hasWebGPU ? 'webgpu' : 'webgl',
        powerPreference: pixiConfig.rendering.powerPreference,
    };
};

export default pixiConfig;
