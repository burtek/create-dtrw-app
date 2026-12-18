import { createApp } from '../src/app';


export const setupApp = async ({ closeAfterAll = true } = {}) => {
    const { app, shutdown } = await createApp({ logger: { level: 'warn' } });
    await app.ready();

    afterAll(async () => {
        if (closeAfterAll) {
            await app.close();
        }
    });

    return { app: await app, shutdown };
};
