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
        process.env.PORT = '4000';

        const { env } = await import('./config.js');

        expect(env).toMatchObject({
            /* eslint-disable @typescript-eslint/naming-convention */
            NODE_ENV: 'test',
            PORT: 4000
            /* eslint-enable @typescript-eslint/naming-convention */
        });
    });

    it('throws on invalid environment variables', async () => {
        process.env.NODE_ENV = 'invalid';

        await expect(import('./config.js')).rejects.toThrow('Environment validation failed');
    });
});
