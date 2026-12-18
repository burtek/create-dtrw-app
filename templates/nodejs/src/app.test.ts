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
});
