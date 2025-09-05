# Podman Desktop – 3 Million Downloads Celebration

A fast, modern Pixi.js-powered microsite celebrating Podman Desktop reaching 3 million downloads. Podman Desktop is the
best free and open source tool for developers to work with Containers and Kubernetes. This interactive experience is
built with TypeScript, featuring WebGL/WebGPU rendering, particle systems, theme switching, and performance monitoring.

## Features

- **High-Performance Rendering**: Pixi.js 8.13.0 with WebGL/WebGPU support and intelligent fallback
- **Interactive Particle Systems**: Symmetrical particles with noise-driven swarms for dynamic visuals
- **Responsive Design**: Full-screen canvas that adapts to any screen size with proper centering
- **Retina/HiDPI Support**: Crystal-clear graphics on high-resolution displays with automatic resolution detection
- **Modern UI Components**: Rounded corners, smooth animations, and polished visual design
- **Theme System**: Light/dark/system theme detection with manual override and live theme switching
- **Audio Integration**: Smart sound loading with file existence checking and user interaction compliance
- **Performance Monitoring**: Real-time FPS counter, memory usage, and comprehensive performance metrics
- **TypeScript**: Fully typed codebase with strict mode compliance for better development experience
- **Modern Development**: Hot reload with Vite 7.x for lightning-fast iteration
- **Accessibility**: WCAG compliant with screen reader support and keyboard navigation
- **SEO Optimized**: Meta tags, Open Graph support, and proper semantic HTML

## Quick Start

### Prerequisites

- Node.js 18.0.0 or higher
- pnpm 10.15.1 or higher
- Git with GPG or SSH signing configured (required for commits)

### Installation

1. Clone the repository:

```bash
git clone https://codeberg.org/vancura/podman-desktop-3m-celebration-microsite.git
cd podman-desktop-3m-celebration-microsite
```

2. Install dependencies:

```bash
pnpm install
```

3. Configure commit signing (required):

#### Option A: SSH Signing (Recommended)

```bash
git config --global user.signingkey ~/.ssh/id_ed25519.pub
git config --global gpg.format ssh
git config --global commit.gpgsign true
```

#### Option B: GPG Signing

```bash
git config --global user.signingkey YOUR_GPG_KEY_ID
git config --global commit.gpgsign true
```

4. Start the development server:

```bash
pnpm run dev
```

5. Open your browser and navigate to `http://localhost:3000`

## Development

### Scripts

- `pnpm run dev` - Start development server with hot reload
- `pnpm run build` - Build for production (includes cleaning and type checking)
- `pnpm run preview` - Preview production build locally
- `pnpm run type-check` - Run TypeScript type checking
- `pnpm run lint` - Lint code with ESLint
- `pnpm run lint:fix` - Lint and auto-fix code issues
- `pnpm run format` - Format code with Prettier
- `pnpm run clean` - Clean build artifacts

### Code Formatting

The project uses **Prettier** with a comprehensive configuration in `.prettierrc`:

- **Base Settings**: Single quotes, 4-space indentation, 100-character line width
- **Import Organization**: Automatic import sorting with `prettier-plugin-organize-imports`
- **File-Specific Rules**:
  - Markdown: 120 characters, 2-space indentation
  - JSON/YAML: 2-space indentation
  - CSS: Double quotes, 4-space indentation
  - HTML: 4-space indentation, 120-character width
- **Line Endings**: LF (Unix-style) for cross-platform compatibility

Prettier runs automatically via git hooks and can be manually executed with `pnpm run format`.

### Development Workflow

This project uses **Husky** for automated git hooks to ensure code quality:

#### Pre-commit Hook

Automatically runs on every commit:

- **Lint-staged**: Runs Prettier on staged files only
- **Code formatting**: Auto-formats staged files

#### Commit Message Hook

Validates commit signatures:

- **GPG/SSH signing required**: All commits must be signed
- **Helpful error messages**: Guides you through setup if signing fails

#### Working with Git Hooks

```bash
# Normal development - hooks run automatically
git add .
git commit -m "feat: add new feature"  # Hooks run automatically

# If you need to bypass hooks (not recommended)
git commit --no-verify -m "emergency fix"
```

### Project Structure

```text
src/
├── components/          # Pixi.js UI components
│   ├── CelebrationScene.ts      # Main celebration scene
│   ├── EventManager.ts          # Event handling system
│   ├── LayoutManager.ts         # Layout management
│   ├── PerformancePanel.ts      # Performance monitoring UI
│   ├── SymmetricalParticles.ts  # Particle systems
│   ├── ThemeToggle.ts           # Theme switching UI
│   └── TilingBackground.ts      # Background rendering
├── config/             # Configuration files
│   └── pixi.ts         # Pixi.js settings and options
├── types/              # TypeScript type definitions
│   └── theme.ts        # Theme system types
├── utils/              # Utility modules
│   ├── logger.ts       # Logging system
│   ├── performance.ts  # Performance monitoring
│   ├── sound.ts        # Audio management
│   └── theme.ts        # Theme management
└── main.ts            # Application entry point

public/
├── assets/
│   └── sprites/        # Image assets
└── manifest.json       # Web app manifest
```

### Configuration

The microsite is highly configurable through `src/config/pixi.ts`:

- **Rendering Settings**: WebGL/WebGPU auto-detection with fallback, resolution scaling, antialiasing
- **Performance Options**: FPS targets, monitoring toggles, power preference optimization
- **Theme Configuration**: Default theme, override options, automatic browser theme detection
- **Audio Settings**: Volume levels, smart loading, user interaction compliance
- **Debug Options**: Development-specific features, performance logging, bounds visualization

### Adding Audio Assets

Place audio files in `public/assets/sounds/`.

**Note**: The audio system automatically checks for file existence and gracefully handles missing assets. Audio is
initialized only after user interaction to comply with browser security policies.

### Theme Customization

Themes are defined in `src/types/theme.ts`. The system supports:

- **Light Theme**: Clean, bright colors for daytime use
- **Dark Theme**: Easy on the eyes for low-light environments
- **System Theme**: Automatically follows browser/OS preference

Add custom themes by extending the `ThemeColors` interface and updating the theme manager.

## Controls

### Keyboard Shortcuts

- `F1` - Toggle performance panel
- `F2` - Toggle audio mute
- `Escape` - Clear focus (accessibility)

### Theme Switching

Use the polished theme toggle buttons in the top-right corner to customize your Podman Desktop celebration experience:

- Light theme - Clean, bright interface
- Dark theme - Easy on the eyes for low-light environments
- System theme - Automatically follows browser/OS preference

The theme system features rounded UI elements, smooth transitions, and live updates across all interface components.

## Deployment

### Vercel (Recommended)

This project is optimized for Vercel deployment:

1. Fork/clone the repository to your GitHub account
2. Connect your repository to Vercel
3. Deploy with zero configuration

### Manual Build

```bash
pnpm run build
```

The built files will be in the `dist/` directory, ready for deployment to any static hosting service.

### Environment Variables

No environment variables are required for basic functionality. All configuration is handled through the config files.

## Performance Optimization

The microsite is optimized for speed and efficiency:

- **Code Splitting**: Automatic chunking for optimal loading (Pixi.js and vendor chunks)
- **Asset Optimization**: Smart audio loading with existence checks
- **Memory Management**: Proper cleanup, disposal, and error handling
- **Power Efficiency**: Adaptive performance based on device capabilities
- **WebGL/WebGPU**: Intelligent renderer selection with automatic fallback
- **Resolution Scaling**: Automatic retina/HiDPI detection and optimization

### Performance Monitoring

Press `F1` in development mode to view the polished performance panel with real-time metrics:

- **FPS Display**: Current and average FPS with color-coded status indicators
- **Frame Timing**: Detailed breakdown of update, render, and total frame times
- **Memory Usage**: Real-time memory consumption tracking (where available)
- **Performance Alerts**: Automatic warnings for poor performance detection
- **Dropped Frames**: Counter for performance optimization insights

The performance panel features a modern rounded design that adapts to the current theme.

## Browser Support

- **Modern Browsers**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **WebGL Support**: Required for optimal performance with automatic fallback
- **WebGPU Support**: Automatically detected and used when available for enhanced performance
- **Audio Support**: Web Audio API with user interaction compliance and graceful fallbacks
- **Mobile Browsers**: Full support for iOS Safari and Android Chrome with touch optimization

## Mobile Support

The microsite is fully responsive and optimized for mobile devices:

- Touch-friendly controls
- Adaptive rendering quality
- Battery-aware performance
- Responsive UI scaling

## Accessibility

Accessibility features include:

- **Screen Reader Support**: Proper ARIA labels and descriptions
- **Keyboard Navigation**: Full keyboard accessibility
- **High Contrast Mode**: Automatic detection and adaptation
- **Reduced Motion**: Respects `prefers-reduced-motion` setting
- **Focus Management**: Clear focus indicators and logical tab order

## Contributing

We welcome contributions! Please see our contributing guidelines:

1. Fork the repository
2. Configure commit signing (GPG or SSH) - **required**
3. Create a feature branch: `git checkout -b feature-name`
4. Make your changes with proper TypeScript types
5. Test thoroughly across browsers (git hooks will run automatically)
6. Submit a pull request

### Development Guidelines

- **Code Quality**: ESLint and Prettier run automatically via git hooks
- **TypeScript**: Maintain strict mode compliance - type checking runs on commit
- **Commit Signing**: All commits must be GPG or SSH signed (enforced by hooks)
- **Documentation**: Add JSDoc comments for public APIs
- **Testing**: Test on multiple browsers and devices
- **Accessibility**: Ensure WCAG standards are met
- **Git Workflow**: Use conventional commit messages (e.g., `feat:`, `fix:`, `docs:`)

### First-time Setup for Contributors

```bash
# 1. Fork and clone
git clone YOUR_FORK_URL
cd podman-desktop-3m-celebration-microsite

# 2. Install dependencies (this will set up Husky automatically)
pnpm install

# 3. Configure signing (choose one)
# SSH Signing (recommended):
git config user.signingkey ~/.ssh/id_ed25519.pub
git config gpg.format ssh
git config commit.gpgsign true

# GPG Signing:
git config user.signingkey YOUR_GPG_KEY_ID
git config commit.gpgsign true

# 4. Test your setup
git add .
git commit -m "test: verify setup"  # Should run hooks and require signing
```

## License

MIT License - see the [LICENSE](LICENSE) file for details.

## About

This microsite celebrates the incredible milestone of 3 million downloads for Podman Desktop – the best free and open
source tool for developers to work with Containers and Kubernetes. Podman Desktop is published by Red Hat and provides
an intuitive and user-friendly interface to effortlessly build, manage, and deploy containers and Kubernetes – all from
your desktop.

This celebration experience showcases modern web technologies while providing an engaging, accessible tribute to the
Podman Desktop community.

Built by [@vancura](https://github.com/vancura) for the Podman Desktop community and Red Hat.

---

**Tech Stack**: Pixi.js 8.13.0, TypeScript 5.9.x, Vite 7.x, @pixi/sound 6.x, Husky 9.x + lint-staged 16.x, ESLint 9.x,
Prettier 3.x, alea 1.x, simplex-noise 4.x
