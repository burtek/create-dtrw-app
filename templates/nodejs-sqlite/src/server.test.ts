describe('server bootstrap', () => {
    beforeEach(() => {
        vitest.resetModules();
        vitest.restoreAllMocks();
    });

    it('starts the server and runs migrations', async () => {
        const listen = vitest.fn().mockResolvedValue(undefined);
        const runMigrations = vitest.fn().mockResolvedValue(undefined);
        const shutdown = vitest.fn();
        const app = {
            ready: vitest.fn().mockResolvedValue(undefined),
            listen,
            database: { runMigrations },
            log: { error: vitest.fn() }
        };

        vitest.doMock('./app.js', () => ({
            createApp: vitest.fn().mockResolvedValue({ app, shutdown })
        }));
        vitest.doMock('./config.js', () => ({
            /* eslint-disable @typescript-eslint/naming-convention */
            env: {
                NODE_ENV: 'test',
                PORT: 4222
            }
            /* eslint-enable @typescript-eslint/naming-convention */
        }));

        const onSpy = vitest.spyOn(process, 'on').mockReturnValue(process);

        await import('./server.js');

        await vitest.waitFor(() => {
            expect(app.ready).toHaveBeenCalled();
            expect(runMigrations).toHaveBeenCalledWith(app.log);
            expect(listen).toHaveBeenCalledWith({
                port: 4222,
                host: '0.0.0.0'
            });
        });

        expect(onSpy).toHaveBeenCalledWith('SIGINT', expect.any(Function));
        expect(onSpy).toHaveBeenCalledWith('SIGTERM', expect.any(Function));
    });
});
