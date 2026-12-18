import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';


// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    server: {
        proxy: { // dev only!
            '/api': {
                target: 'http://localhost:4000',
                changeOrigin: true,
                rewrite: path => path.replace(/^\/api/, '')
            }
        },
        port: 3000
    },
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: './setup-tests.ts',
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
            exclude: ['**/*.test.{ts,tsx}']
        }
    }
});
