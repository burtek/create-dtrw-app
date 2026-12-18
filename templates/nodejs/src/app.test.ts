import type { FastifyInstance } from 'fastify';

import { setupApp } from 'tests/setup-app';


describe('app', () => {
    let app: FastifyInstance;

    beforeEach(async () => {
        ({ app } = await setupApp());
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
