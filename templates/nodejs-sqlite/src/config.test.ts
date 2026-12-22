import { resolve } from 'node:path';


describe('config', () => {
    const baseEnv = process.env;

    beforeEach(() => {
        vitest.resetModules();
        process.env = { ...baseEnv };
    });

    afterAll(() => {
        process.env = baseEnv;
    });

    it('loads valid environment variables', async () => {
        process.env.NODE_ENV = 'test';
        process.env.PORT = '4001';
        process.env.DB_FILE_NAME = './development/test.db';
        process.env.DB_MIGRATIONS_FOLDER = './drizzle';

        const { env } = await import('./config.js');

        expect(env.NODE_ENV).toBe('test');
        expect(env.PORT).toBe(4001);
        expect(env.DB_FILE_NAME).toBe(resolve(import.meta.dirname, '..', './development/test.db'));
        expect(env.DB_MIGRATIONS_FOLDER).toBe(resolve(import.meta.dirname, '..', './drizzle'));
    });

    it('throws on invalid environment variables', async () => {
        process.env.NODE_ENV = 'test';
        process.env.PORT = '4001';
        process.env.DB_FILE_NAME = '';
        process.env.DB_MIGRATIONS_FOLDER = './drizzle';

        await expect(import('./config.js')).rejects.toThrow('Environment validation failed');
    });
});
