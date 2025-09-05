import alea from 'alea';
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { createNoise2D } from 'simplex-noise';

import { logger } from '../utils/logger';

import type { ThemeConfig } from '../types/theme';

// ==================== TYPES ====================

interface Vector2 {
    x: number;
    y: number;
}

interface ParticleData {
    id: number;
    sprite: Sprite;
    currentSwarmId: string;
    targetSwarmId: string | null;
    angleInSwarm: number; // Current angle position in the swarm (0-2π)
    targetAngleInSwarm: number; // Target angle for smooth interpolation
    radiusInSwarm: number; // Current distance from swarm center
    targetRadiusInSwarm: number; // Target radius for in/out movement
    transferProgress: number; // 0-1 for smooth swarm transfers
    transferStartPos: Vector2;
    animationPhase: number; // For sprite sheet animation later
}

interface SwarmData {
    id: string;
    center: Vector2;
    targetCenter: Vector2;
    velocity: Vector2;
    rotation: number; // Current rotation of entire swarm
    rotationSpeed: number; // Radians per second
    rotationDirection: number; // 1 for CW, -1 for CCW
    polarityTransition: number; // 0-1 for smooth direction changes
    targetPolarityDirection: number;
    particles: Set<number>; // Particle IDs in this swarm
    color: number;
    noiseOffsetX: number;
    noiseOffsetY: number;
    radius: number; // Base radius of the swarm
    breathingPhase: number; // For in/out movement
}

const SYMMETRICAL_CONFIG = {
    // Core system
    TOTAL_PARTICLES: 500,
    SWARM_COUNT: 8,
    MOBILE_PARTICLE_LIMIT: 300,

    // Swarm properties
    SWARM_BASE_RADIUS: 80,
    SWARM_MIN_RADIUS_FACTOR: 0.3, // Particles go in to 30% of radius
    SWARM_MAX_RADIUS_FACTOR: 1.0, // Particles go out to 100% of radius
    SWARM_BREATHING_SPEED: 0.5, // Speed of in/out movement
    SWARM_ROTATION_BASE_SPEED: 0.2, // Base rotation speed (rad/s)
    SWARM_ROTATION_VARIANCE: 0.15, // Random variance in rotation speed
    POLARITY_CHANGE_DURATION: 45000, // 45 seconds for polarity change

    // Movement
    SWARM_MOVE_SPEED: 0.5,
    NOISE_SCALE: 0.002,
    NOISE_STRENGTH: 1.5,
    CENTER_LERP_SPEED: 0.02, // How fast swarms move to target positions

    // Particle behavior
    ANGLE_LERP_SPEED: 0.05, // How fast particles adjust to new angles
    RADIUS_LERP_SPEED: 0.03, // How fast particles move in/out
    TRANSFER_DURATION: 2000, // ms for particle to transfer between swarms
    TRANSFER_CHECK_INTERVAL: 500, // Check for transfers every N ms
    TRANSFER_DISTANCE_THRESHOLD: 150, // Max distance to trigger transfer

    // Collision avoidance
    COLLISION_RADIUS: 8,
    COLLISION_FORCE: 0.5,
    CENTER_AVOIDANCE_RADIUS: 30,

    // Visual
    PARTICLE_SIZE: 20,
    PARTICLE_ALPHA: 1,

    // Performance
    PHYSICS_UPDATE_RATE: 30, // Hz
    RENDER_INTERPOLATION: true,
};

// ==================== MAIN SYMMETRICAL PARTICLE SYSTEM ====================

export class SymmetricalParticles extends Container {
    private particles: ParticleData[] = [];
    private swarms: Map<string, SwarmData> = new Map();
    private particleContainer: Container;

    private particleTexture: Texture | undefined;

    private noise2D = createNoise2D(alea('symmetrical-swarm'));

    private themeConfig: ThemeConfig;
    private screenWidth = 0;
    private screenHeight = 0;

    private lastTransferCheck = 0;
    private time = 0;
    private lastFrameTime = 0;
    private accumulator = 0;

    private isInitialized = false;
    private isMobile = false;
    private maxParticles = SYMMETRICAL_CONFIG.TOTAL_PARTICLES;

    constructor(themeConfig: ThemeConfig) {
        super();
        this.themeConfig = themeConfig;
        this.particleContainer = new Container();
        this.particleContainer.sortableChildren = false;
        this.addChild(this.particleContainer);

        // Detect mobile device
        this.detectMobileDevice();

        // Initialize the system
        this.initialize();

        logger.debug('Symmetrical particle system created', {
            maxParticles: this.maxParticles,
            isMobile: this.isMobile,
        });
    }

    private detectMobileDevice(): void {
        this.isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
            navigator.userAgent
        );
        if (this.isMobile) {
            this.maxParticles = SYMMETRICAL_CONFIG.MOBILE_PARTICLE_LIMIT;
        }
    }

    private initialize(): void {
        // Create swarms first
        this.createSwarms();

        // Create particles and distribute them among swarms
        this.createParticles();

        this.isInitialized = true;
        this.lastFrameTime = performance.now();
    }

    private createSwarms(): void {
        const colors = [
            this.themeConfig.colors.primary,
            this.themeConfig.colors.accent,
            this.themeConfig.colors.success,
            this.themeConfig.colors.warning,
        ];

        const angleStep = (Math.PI * 2) / SYMMETRICAL_CONFIG.SWARM_COUNT;

        for (let i = 0; i < SYMMETRICAL_CONFIG.SWARM_COUNT; i++) {
            const angle = i * angleStep;
            const distance = 200 + Math.random() * 100;

            const swarm: SwarmData = {
                id: `swarm-${i}`,
                center: {
                    x: (this.screenWidth || 960) / 2 + Math.cos(angle) * distance,
                    y: (this.screenHeight || 540) / 2 + Math.sin(angle) * distance,
                },
                targetCenter: { x: 0, y: 0 },
                velocity: { x: 0, y: 0 },
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed:
                    SYMMETRICAL_CONFIG.SWARM_ROTATION_BASE_SPEED +
                    (Math.random() - 0.5) * SYMMETRICAL_CONFIG.SWARM_ROTATION_VARIANCE,
                rotationDirection: Math.random() > 0.5 ? 1 : -1,
                polarityTransition: 0,
                targetPolarityDirection: Math.random() > 0.5 ? 1 : -1,
                particles: new Set(),
                color: colors[i % colors.length],
                noiseOffsetX: Math.random() * 1000,
                noiseOffsetY: Math.random() * 1000,
                radius: SYMMETRICAL_CONFIG.SWARM_BASE_RADIUS,
                breathingPhase: Math.random() * Math.PI * 2,
            };

            swarm.targetCenter = { ...swarm.center };
            this.swarms.set(swarm.id, swarm);
        }
    }

    private createParticles(): void {
        const swarmsArray = Array.from(this.swarms.values());
        const particlesPerSwarm = Math.floor(this.maxParticles / swarmsArray.length);

        let particleId = 0;

        for (const swarm of swarmsArray) {
            const particleCount = Math.min(
                particlesPerSwarm + (Math.random() > 0.5 ? 1 : 0),
                this.maxParticles - particleId
            );

            for (let i = 0; i < particleCount && particleId < this.maxParticles; i++) {
                // Create sprite (will be replaced with sprite sheet later)
                const sprite = new Sprite(); // Texture will be assigned later
                sprite.anchor.set(0.5, 0.5);
                sprite.tint = swarm.color;

                // Calculate initial angle for even distribution
                const angleInSwarm = (i / particleCount) * Math.PI * 2;
                const radiusInSwarm =
                    SYMMETRICAL_CONFIG.SWARM_BASE_RADIUS *
                    (SYMMETRICAL_CONFIG.SWARM_MIN_RADIUS_FACTOR +
                        Math.random() *
                            (SYMMETRICAL_CONFIG.SWARM_MAX_RADIUS_FACTOR -
                                SYMMETRICAL_CONFIG.SWARM_MIN_RADIUS_FACTOR));

                const particle: ParticleData = {
                    id: particleId,
                    sprite,
                    currentSwarmId: swarm.id,
                    targetSwarmId: null,
                    angleInSwarm,
                    targetAngleInSwarm: angleInSwarm,
                    radiusInSwarm,
                    targetRadiusInSwarm: radiusInSwarm,
                    transferProgress: 0,
                    transferStartPos: { x: 0, y: 0 },
                    animationPhase: Math.random() * Math.PI * 2,
                };

                // Set initial position
                this.updateParticlePosition(particle, swarm);

                swarm.particles.add(particleId);
                this.particles.push(particle);
                this.particleContainer.addChild(sprite);

                particleId++;
            }
        }

        logger.debug('Symmetrical particles created', {
            totalParticles: particleId,
            swarmCount: swarmsArray.length,
        });
    }

    private updateParticlePosition(particle: ParticleData, swarm: SwarmData): void {
        const x =
            swarm.center.x +
            Math.cos(particle.angleInSwarm + swarm.rotation) * particle.radiusInSwarm;
        const y =
            swarm.center.y +
            Math.sin(particle.angleInSwarm + swarm.rotation) * particle.radiusInSwarm;

        particle.sprite.position.set(x, y);
    }

    private get app() {
        // Walk up the display tree to find the Application
        let current = this.parent;
        while (current) {
            if ('renderer' in current) {
                return current as any;
            }
            current = current.parent;
        }
        return null;
    }

    updateAnimations(): void {
        if (!this.isInitialized) return;

        // Lazily create and assign particle texture once the renderer is available
        if (!this.particleTexture && this.app) {
            const graphics = new Graphics();
            graphics
                .circle(0, 0, SYMMETRICAL_CONFIG.PARTICLE_SIZE)
                .fill({ color: 0xffffff, alpha: SYMMETRICAL_CONFIG.PARTICLE_ALPHA });

            this.particleTexture = this.app.renderer.generateTexture(graphics);
            graphics.destroy();

            // Assign the created texture to all particle sprites
            for (const particle of this.particles) {
                particle.sprite.texture = this.particleTexture;
            }
        }

        const now = performance.now();
        const deltaTime = Math.min(now - this.lastFrameTime, 33.33); // Cap at 30fps
        this.lastFrameTime = now;

        this.time += deltaTime;
        this.accumulator += deltaTime;

        // Fixed timestep physics updates
        const fixedTimeStep = 1000 / SYMMETRICAL_CONFIG.PHYSICS_UPDATE_RATE;
        while (this.accumulator >= fixedTimeStep) {
            this.fixedUpdate(fixedTimeStep / 1000);
            this.accumulator -= fixedTimeStep;
        }

        // Interpolated rendering
        if (SYMMETRICAL_CONFIG.RENDER_INTERPOLATION) {
            const alpha = this.accumulator / fixedTimeStep;
            this.renderInterpolated(alpha);
        }
    }

    private fixedUpdate(deltaTime: number): void {
        // Update swarm positions and rotations
        this.updateSwarms(deltaTime);

        // Update particle movements within swarms
        this.updateParticlesInSwarms(deltaTime);

        // Check for particle transfers between swarms
        if (this.time - this.lastTransferCheck > SYMMETRICAL_CONFIG.TRANSFER_CHECK_INTERVAL) {
            this.checkParticleTransfers();
            this.lastTransferCheck = this.time;
        }

        // Update ongoing transfers
        this.updateTransfers(deltaTime);

        // Handle collisions
        this.handleCollisions();
    }

    private updateSwarms(deltaTime: number): void {
        this.swarms.forEach(swarm => {
            // Update swarm center with Perlin noise
            const noiseX = this.noise2D(
                swarm.noiseOffsetX + this.time * 0.0001,
                swarm.noiseOffsetY
            );
            const noiseY = this.noise2D(
                swarm.noiseOffsetX,
                swarm.noiseOffsetY + this.time * 0.0001
            );

            swarm.targetCenter.x = this.screenWidth / 2 + noiseX * this.screenWidth * 0.3;
            swarm.targetCenter.y = this.screenHeight / 2 + noiseY * this.screenHeight * 0.3;

            // Smooth movement to target
            swarm.center.x +=
                (swarm.targetCenter.x - swarm.center.x) * SYMMETRICAL_CONFIG.CENTER_LERP_SPEED;
            swarm.center.y +=
                (swarm.targetCenter.y - swarm.center.y) * SYMMETRICAL_CONFIG.CENTER_LERP_SPEED;

            // Keep swarms on screen with soft boundaries
            const margin = 100;
            if (swarm.center.x < margin) {
                swarm.velocity.x += 2;
            } else if (swarm.center.x > this.screenWidth - margin) {
                swarm.velocity.x -= 2;
            }
            if (swarm.center.y < margin) {
                swarm.velocity.y += 2;
            } else if (swarm.center.y > this.screenHeight - margin) {
                swarm.velocity.y -= 2;
            }

            // Apply velocity with damping
            swarm.center.x += swarm.velocity.x * deltaTime;
            swarm.center.y += swarm.velocity.y * deltaTime;
            swarm.velocity.x *= 0.95;
            swarm.velocity.y *= 0.95;

            // Update swarm rotation
            swarm.rotation += swarm.rotationSpeed * swarm.rotationDirection * deltaTime;

            // Handle polarity changes (smooth rotation direction changes)
            if (Math.random() < 0.0001) {
                // Randomly trigger polarity change
                swarm.targetPolarityDirection *= -1;
            }

            if (swarm.targetPolarityDirection !== swarm.rotationDirection) {
                swarm.polarityTransition += deltaTime / SYMMETRICAL_CONFIG.POLARITY_CHANGE_DURATION;
                if (swarm.polarityTransition >= 1) {
                    swarm.rotationDirection = swarm.targetPolarityDirection;
                    swarm.polarityTransition = 0;
                }
                // Smooth transition using cosine interpolation
                const transition = (1 - Math.cos(swarm.polarityTransition * Math.PI)) / 2;
                swarm.rotationSpeed =
                    SYMMETRICAL_CONFIG.SWARM_ROTATION_BASE_SPEED * (1 - transition * 0.8);
            }

            // Update breathing phase for in/out movement
            swarm.breathingPhase += SYMMETRICAL_CONFIG.SWARM_BREATHING_SPEED * deltaTime;
        });
    }

    private updateParticlesInSwarms(_deltaTime: number): void {
        this.particles.forEach(particle => {
            if (particle.targetSwarmId) return; // Skip particles in transfer

            const swarm = this.swarms.get(particle.currentSwarmId);
            if (!swarm) return;

            // Recalculate target angle based on particle count in swarm
            const particlesInSwarm = Array.from(swarm.particles);
            const particleIndex = particlesInSwarm.indexOf(particle.id);
            if (particleIndex !== -1) {
                particle.targetAngleInSwarm =
                    (particleIndex / particlesInSwarm.length) * Math.PI * 2;
            }

            // Smooth angle interpolation
            let angleDiff = particle.targetAngleInSwarm - particle.angleInSwarm;
            // Handle wrap-around
            if (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            if (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            particle.angleInSwarm += angleDiff * SYMMETRICAL_CONFIG.ANGLE_LERP_SPEED;

            // Calculate breathing radius (in/out movement)
            const breathingFactor =
                (Math.sin(swarm.breathingPhase + particle.angleInSwarm) + 1) / 2;
            particle.targetRadiusInSwarm =
                swarm.radius *
                (SYMMETRICAL_CONFIG.SWARM_MIN_RADIUS_FACTOR +
                    breathingFactor *
                        (SYMMETRICAL_CONFIG.SWARM_MAX_RADIUS_FACTOR -
                            SYMMETRICAL_CONFIG.SWARM_MIN_RADIUS_FACTOR));

            // Smooth radius interpolation
            particle.radiusInSwarm +=
                (particle.targetRadiusInSwarm - particle.radiusInSwarm) *
                SYMMETRICAL_CONFIG.RADIUS_LERP_SPEED;

            // Update position
            this.updateParticlePosition(particle, swarm);
        });
    }

    private checkParticleTransfers(): void {
        this.particles.forEach(particle => {
            if (particle.targetSwarmId) return; // Already transferring

            const currentSwarm = this.swarms.get(particle.currentSwarmId);
            if (!currentSwarm) return;

            let closestSwarm: SwarmData | undefined = undefined;
            let closestDistance = SYMMETRICAL_CONFIG.TRANSFER_DISTANCE_THRESHOLD;

            // Find closest swarm
            this.swarms.forEach(swarm => {
                if (swarm.id === particle.currentSwarmId) return;

                const dx = particle.sprite.position.x - swarm.center.x;
                const dy = particle.sprite.position.y - swarm.center.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < closestDistance) {
                    closestDistance = distance;
                    closestSwarm = swarm;
                }
            });

            // Initiate transfer if close enough to another swarm
            if (closestSwarm !== undefined && Math.random() < 0.1) {
                // 10% chance per check
                particle.targetSwarmId = (closestSwarm as SwarmData).id;
                particle.transferProgress = 0;
                particle.transferStartPos = {
                    x: particle.sprite.position.x,
                    y: particle.sprite.position.y,
                };
            }
        });
    }

    private updateTransfers(deltaTime: number): void {
        this.particles.forEach(particle => {
            if (!particle.targetSwarmId) return;

            const targetSwarm = this.swarms.get(particle.targetSwarmId);
            const currentSwarm = this.swarms.get(particle.currentSwarmId);
            if (!targetSwarm || !currentSwarm) return;

            // Update transfer progress
            particle.transferProgress += (deltaTime * 1000) / SYMMETRICAL_CONFIG.TRANSFER_DURATION;

            if (particle.transferProgress >= 1) {
                // Complete the transfer
                currentSwarm.particles.delete(particle.id);
                targetSwarm.particles.add(particle.id);

                particle.currentSwarmId = particle.targetSwarmId;
                particle.targetSwarmId = null;
                particle.transferProgress = 0;

                // Update sprite color
                particle.sprite.tint = targetSwarm.color;

                // Recalculate angles for both swarms
                this.recalculateSwarmAngles(currentSwarm);
                this.recalculateSwarmAngles(targetSwarm);
            } else {
                // Smooth transfer animation using cubic easing
                const t = particle.transferProgress;
                const eased = t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;

                // Calculate target position in new swarm
                const targetParticlesArray = Array.from(targetSwarm.particles);
                const targetIndex = targetParticlesArray.length; // Add at end
                const targetAngle = (targetIndex / (targetParticlesArray.length + 1)) * Math.PI * 2;
                const targetRadius = targetSwarm.radius * 0.7; // Mid-radius

                const targetX =
                    targetSwarm.center.x +
                    Math.cos(targetAngle + targetSwarm.rotation) * targetRadius;
                const targetY =
                    targetSwarm.center.y +
                    Math.sin(targetAngle + targetSwarm.rotation) * targetRadius;

                // Interpolate position
                particle.sprite.position.x =
                    particle.transferStartPos.x + (targetX - particle.transferStartPos.x) * eased;
                particle.sprite.position.y =
                    particle.transferStartPos.y + (targetY - particle.transferStartPos.y) * eased;

                // Fade color during transfer
                const currentColor = currentSwarm.color;
                const targetColor = targetSwarm.color;
                particle.sprite.tint = this.lerpColor(currentColor, targetColor, eased);
            }
        });
    }

    private recalculateSwarmAngles(swarm: SwarmData): void {
        const particlesArray = Array.from(swarm.particles);
        particlesArray.forEach((particleId, index) => {
            const particle = this.particles.find(p => p.id === particleId);
            if (particle) {
                particle.targetAngleInSwarm = (index / particlesArray.length) * Math.PI * 2;
            }
        });
    }

    private handleCollisions(): void {
        // Simple collision avoidance between particles
        for (let i = 0; i < this.particles.length; i++) {
            for (let j = i + 1; j < this.particles.length; j++) {
                const p1 = this.particles[i];
                const p2 = this.particles[j];

                const dx = p2.sprite.position.x - p1.sprite.position.x;
                const dy = p2.sprite.position.y - p1.sprite.position.y;
                const distSq = dx * dx + dy * dy;
                const minDist = SYMMETRICAL_CONFIG.COLLISION_RADIUS * 2;

                if (distSq < minDist * minDist && distSq > 0) {
                    const dist = Math.sqrt(distSq);
                    const force = ((minDist - dist) / dist) * SYMMETRICAL_CONFIG.COLLISION_FORCE;

                    p1.sprite.position.x -= (dx / dist) * force;
                    p1.sprite.position.y -= (dy / dist) * force;
                    p2.sprite.position.x += (dx / dist) * force;
                    p2.sprite.position.y += (dy / dist) * force;
                }
            }
        }
    }

    private renderInterpolated(_alpha: number): void {
        // Additional interpolation can be added here if needed
        // Currently positions are updated directly in fixedUpdate
    }

    private lerpColor(color1: number, color2: number, t: number): number {
        const r1 = (color1 >> 16) & 0xff;
        const g1 = (color1 >> 8) & 0xff;
        const b1 = color1 & 0xff;

        const r2 = (color2 >> 16) & 0xff;
        const g2 = (color2 >> 8) & 0xff;
        const b2 = color2 & 0xff;

        const r = Math.round(r1 + (r2 - r1) * t);
        const g = Math.round(g1 + (g2 - g1) * t);
        const b = Math.round(b1 + (b2 - b1) * t);

        return (r << 16) | (g << 8) | b;
    }

    resize(width: number, height: number): void {
        this.screenWidth = width;
        this.screenHeight = height;

        // Adjust swarm positions if needed
        this.swarms.forEach(swarm => {
            if (swarm.center.x > width - 100) {
                swarm.center.x = width - 100;
            }
            if (swarm.center.y > height - 100) {
                swarm.center.y = height - 100;
            }
        });

        logger.debug('Symmetrical particle system resized', { width, height });
    }

    updateTheme(themeConfig: ThemeConfig): void {
        this.themeConfig = themeConfig;

        const colors = [
            themeConfig.colors.primary,
            themeConfig.colors.accent,
            themeConfig.colors.success,
            themeConfig.colors.warning,
        ];

        // Update swarm colors
        let colorIndex = 0;
        this.swarms.forEach(swarm => {
            swarm.color = colors[colorIndex % colors.length];
            colorIndex++;

            // Update particles in this swarm (only if not transferring)
            swarm.particles.forEach(particleId => {
                const particle = this.particles.find(p => p.id === particleId);
                if (particle && !particle.targetSwarmId) {
                    particle.sprite.tint = swarm.color;
                }
            });
        });

        logger.debug('Symmetrical particle system theme updated');
    }

    destroy(): void {
        const destroyStartTime = performance.now();

        try {
            // Clean up particles
            this.particles.forEach(p => p.sprite?.destroy());
            this.particles = [];

            // Clean up systems
            this.particleContainer?.destroy();
            this.swarms.clear();

            // Call parent destroy
            super.destroy();

            const destroyEndTime = performance.now();
            logger.debug('Symmetrical particle system destroyed', {
                destroyTime: destroyEndTime - destroyStartTime,
            });
        } catch (error) {
            logger.error('Error destroying symmetrical particle system', error);
        }
    }
}
