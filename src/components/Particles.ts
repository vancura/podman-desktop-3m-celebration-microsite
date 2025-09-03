import { Container, Graphics } from 'pixi.js';

import type { ThemeConfig } from '../types/theme';

interface ParticleVelocity {
    x: number;
    y: number;
}

interface ParticleGraphics extends Graphics {
    velocity?: ParticleVelocity;
}

export class Particles extends Container {
    private themeConfig: ThemeConfig;
    private particleCount = 20;
    private screenWidth = 0;
    private screenHeight = 0;

    constructor(themeConfig: ThemeConfig) {
        super();

        this.themeConfig = themeConfig;
        this.createParticles();

        // logger.debug('Particles component created');
    }

    private createParticles(): void {
        this.removeChildren();

        for (let i = 0; i < this.particleCount; i++) {
            const particle = new Graphics();
            const colors = [
                this.themeConfig.colors.primary,
                this.themeConfig.colors.accent,
                this.themeConfig.colors.success,
                this.themeConfig.colors.warning,
            ];

            const color = colors[Math.floor(Math.random() * colors.length)];
            particle.rect(0, 0, 8, 8).fill(color);

            particle.position.set(
                Math.random() * this.screenWidth,
                Math.random() * this.screenHeight
            );

            const particleWithVelocity = particle as ParticleGraphics;

            particleWithVelocity.velocity = {
                x: (Math.random() - 0.5) * 2,
                y: Math.random() * 2 + 1,
            };

            this.addChild(particle);
        }
    }

    updateAnimations(): void {
        this.children.forEach(particle => {
            const particleWithVelocity = particle as ParticleGraphics;
            if (particleWithVelocity.velocity) {
                const velocity = particleWithVelocity.velocity;

                particle.position.x += velocity.x;
                particle.position.y += velocity.y;

                if (particle.position.x < 0) {
                    particle.position.x = this.screenWidth;
                }

                if (particle.position.x > this.screenWidth) {
                    particle.position.x = 0;
                }

                if (particle.position.y > this.screenHeight) {
                    particle.position.y = -10;
                    particle.position.x = Math.random() * this.screenWidth;
                }
            }
        });
    }

    resize(width: number, height: number): void {
        this.screenWidth = width;
        this.screenHeight = height;

        this.children.forEach(particle => {
            if (particle.position.x > width) {
                particle.position.x = Math.random() * width;
            }

            if (particle.position.y > height) {
                particle.position.y = Math.random() * height;
            }
        });
    }

    updateTheme(themeConfig: ThemeConfig): void {
        this.themeConfig = themeConfig;

        this.children.forEach(particle => {
            if (particle instanceof Graphics) {
                const colors = [
                    this.themeConfig.colors.primary,
                    this.themeConfig.colors.accent,
                    this.themeConfig.colors.success,
                    this.themeConfig.colors.warning,
                ];

                const color = colors[Math.floor(Math.random() * colors.length)];

                particle.clear();
                particle.rect(0, 0, 8, 8).fill(color);
            }
        });

        // logger.debug('Particles theme updated');
    }

    destroy(): void {
        this.removeChildren();

        super.destroy();

        // logger.debug('Particles component destroyed');
    }
}
