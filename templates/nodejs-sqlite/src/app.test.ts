import type { FastifyInstance } from 'fastify';

import { setupApp } from 'tests/setup-app';


describe('app', () => {
    let app: FastifyInstance;
    let shutdown: (signal: string) => Promise<never>;

    beforeEach(async () => {
        ({ app, shutdown } = await setupApp());
    });

    describe('GET /', () => {
        it('should return 404', async () => {
            const response = await app.inject({
                method: 'GET',
                url: '/'
            });

            expect(response.statusCode).toBe(404);
        });
    });

    describe('shutdown', () => {
        it('should close db and instance', async () => {
            // @ts-expect-error -- we override the never type
            // eslint-disable-next-line
            const processExitSpy = vitest.spyOn(process, 'exit').mockImplementation(() => {});
            // eslint-disable-next-line
            const dbCloseSpy = vitest.spyOn(app.database, 'closeDb').mockImplementation(() => {});

            await shutdown('TEST');

            expect(dbCloseSpy).toHaveBeenCalled();
            expect(processExitSpy).toHaveBeenCalled();

            dbCloseSpy.mockRestore();
            processExitSpy.mockRestore();
        });

        it('should throw when closing fails', async () => {
            const error = new Error('test');

            const dbCloseSpy = vitest.spyOn(app, 'close').mockRejectedValue(error);

            await expect(shutdown('TEST')).rejects.toBe(error);

            expect(dbCloseSpy).toHaveBeenCalled();

            dbCloseSpy.mockRestore();
        });
    });
});
