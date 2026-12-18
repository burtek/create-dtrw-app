import { resolve } from 'node:path';

import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';


config({ path: resolve(import.meta.dirname, '.env.test') });

// https://vite.dev/config/
export default defineConfig({
    resolve: { tsconfigPaths: true },
    test: {
        globals: true,
        environment: 'node',
        maxWorkers: 1,
        coverage: {
            provider: 'v8',
            reporter: ['json', 'html', 'json-summary'],
            reportOnFailure: true,
            thresholds: {
                lines: 85,
                statements: 85,
                functions: 85,
                branches: 85
            },
            watermarks: {
                lines: [85, 95],
                statements: [85, 95],
                functions: [85, 95],
                branches: [85, 95]
            },
            include: ['src/**/*.{ts,tsx}'],
            exclude: [
                '**/*.test.{ts,tsx}',
                'src/database/schemas/*'
            ]
        }
    }
});
