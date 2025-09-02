import eslint from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import prettierConfig from 'eslint-config-prettier';
import importPlugin from 'eslint-plugin-import';
import perfectionistPlugin from 'eslint-plugin-perfectionist';
import prettier from 'eslint-plugin-prettier';
import promisePlugin from 'eslint-plugin-promise';
import securityPlugin from 'eslint-plugin-security';

export default [
    {
        ignores: [
            '.env*',
            '.pnp.*',
            '**/*.md',
            '**/*.mdx',
            '**/*.min.js',
            '**/build/**',
            '**/coverage/**',
            '**/dist/**',
            '**/node_modules/**',
            'package-lock.json',
            'pnpm-lock.yaml',
            'vite.config.ts.timestamp-*',
        ],
    },
    eslint.configs.recommended,
    {
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
            parser: tsparser,
            parserOptions: {
                ecmaVersion: 2022,
                sourceType: 'module',
                project: './tsconfig.json',
            },
            globals: {
                // Browser globals
                window: 'readonly',
                document: 'readonly',
                navigator: 'readonly',
                console: 'readonly',
                localStorage: 'readonly',
                fetch: 'readonly',
                performance: 'readonly',
                requestAnimationFrame: 'readonly',
                cancelAnimationFrame: 'readonly',
                clearInterval: 'readonly',
                setInterval: 'readonly',
                HTMLElement: 'readonly',
                HTMLCanvasElement: 'readonly',
                ResizeObserver: 'readonly',
                MediaQueryList: 'readonly',
                // Node.js globals
                process: 'readonly',
            },
        },
        plugins: {
            '@typescript-eslint': tseslint,
            prettier: prettier,
            import: importPlugin,
            perfectionist: perfectionistPlugin,
            promise: promisePlugin,
            security: securityPlugin,
        },
        settings: {
            'import/resolver': {
                node: {
                    extensions: ['.js', '.ts', '.mjs'],
                },
                typescript: {
                    alwaysTryTypes: true,
                    project: './tsconfig.json',
                },
            },
            'import/parsers': {
                '@typescript-eslint/parser': ['.ts', '.tsx', '.mjs'],
            },
        },
        rules: {
            // Base configurations
            ...prettierConfig.rules,
            'prettier/prettier': 'error',
            'no-console': ['warn', { allow: ['warn', 'error', 'info', 'debug'] }],
            'no-debugger': 'error',
            'no-unused-vars': 'off', // TypeScript handles this

            // TypeScript-specific rules
            '@typescript-eslint/explicit-function-return-type': 'warn', // Relaxed from error
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
            '@typescript-eslint/no-explicit-any': 'warn', // Relaxed for game development
            '@typescript-eslint/no-non-null-assertion': 'warn',
            '@typescript-eslint/no-floating-promises': 'error',
            '@typescript-eslint/await-thenable': 'error',
            '@typescript-eslint/no-misused-promises': 'error',
            '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],

            // Import management
            'import/no-unresolved': 'off', // TypeScript handles this
            'import/prefer-default-export': 'off',

            // Perfectionist - sort imports (great for large codebases)
            'perfectionist/sort-imports': [
                'error',
                {
                    type: 'natural',
                    order: 'asc',
                    groups: [
                        'builtin',
                        'external',
                        'internal',
                        ['parent', 'sibling', 'index'],
                        'type',
                    ],
                    newlinesBetween: 'always',
                    internalPattern: ['^@/.*'],
                },
            ],

            // Promise handling (important for asset loading in games)
            ...promisePlugin.configs.recommended.rules,
            'promise/always-return': 'warn',
            'promise/catch-or-return': 'warn',

            // Security rules (important for web games)
            ...securityPlugin.configs.recommended.rules,
            'security/detect-object-injection': 'warn',

            // Code quality rules
            eqeqeq: ['error', 'always'],
            'prefer-const': 'error',
            complexity: ['warn', { max: 15 }],
            'max-len': ['warn', { code: 120, ignoreUrls: true, ignoreStrings: true }],

            // Magic number detection (game-development optimized)
            '@typescript-eslint/no-magic-numbers': [
                'warn',
                {
                    ignoreArrayIndexes: true,
                    ignoreDefaultValues: true,
                    ignore: [
                        -1, -5, 0, 0.1, 0.5, 0.7, 1, 2, 3, 4, 5, 6, 8, 10, 20, 30, 35, 45, 50, 55,
                        60, 90, 100, 120, 180, 255, 300, 360, 500, 1000, 1024, 5000,
                    ],
                    ignoreEnums: true,
                    ignoreNumericLiteralTypes: true,
                    ignoreReadonlyClassProperties: true,
                    detectObjects: false,
                },
            ],
        },
    },
    {
        files: ['*.config.js', '*.config.ts', '*.config.mjs'],
        languageOptions: {
            globals: {
                __dirname: 'readonly',
                __filename: 'readonly',
                process: 'readonly',
            },
        },
        rules: {
            'import/no-default-export': 'off',
            '@typescript-eslint/no-require-imports': 'off',
            'no-undef': 'off', // Node.js globals in config files
        },
    },
];
