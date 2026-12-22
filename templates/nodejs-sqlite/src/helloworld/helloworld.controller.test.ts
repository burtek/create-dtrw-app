import type { FastifyInstance } from 'fastify';

import { setupApp } from 'tests/setup-app';

import { dummy } from '../database/schemas/dummy.js';


describe('HelloWorldController', () => {
    let app: FastifyInstance;

    beforeEach(async () => {
        ({ app } = await setupApp());
        await app.database.db.delete(dummy);
    });

    it('returns hello world text enriched with database data', async () => {
        const response = await app.inject({
            method: 'GET',
            url: '/hello'
        });

        expect(response.statusCode).toBe(200);
        expect(response.body).toBe('hello world from backend-sqlite -- name: some name');
    });

    it('reuses existing db entry when available', async () => {
        const firstEntry = await app.helloWorldService.getDBEntry();
        const secondEntry = await app.helloWorldService.getDBEntry();

        expect(secondEntry).toStrictEqual(firstEntry);
    });
});
