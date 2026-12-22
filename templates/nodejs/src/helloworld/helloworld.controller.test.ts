import type { FastifyInstance } from 'fastify';

import { setupApp } from 'tests/setup-app';


describe('HelloWorldController', () => {
    let app: FastifyInstance;

    beforeEach(async () => {
        ({ app } = await setupApp());
    });

    it('returns hello world text', async () => {
        const response = await app.inject({
            method: 'GET',
            url: '/hello'
        });

        expect(response.statusCode).toBe(200);
        expect(response.body).toBe('hello world from backend');
    });
});
