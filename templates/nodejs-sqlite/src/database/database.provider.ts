import type { Client } from '@libsql/client/node';
import { createClient } from '@libsql/client/node';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { drizzle } from 'drizzle-orm/libsql/node';
import type { FastifyBaseLogger, FastifyPluginCallback } from 'fastify';
import fp from 'fastify-plugin';

import { env } from '../config.js';

import { relations } from './schemas/index.js';


const name = 'database-provider';
const decorator = 'database';
export const meta = { name, decorator } as const;

const makeDb = (client: Client) => drizzle({ client, relations });
export type DB = ReturnType<typeof makeDb>;

class DatabaseProvider {
    private readonly dbClient: Client;
    private readonly drizzleDb: DB;

    constructor(private readonly app: FastifyInstance) {
        this.dbClient = createClient({ url: `file:${env.DB_FILE_NAME}` });
        this.drizzleDb = makeDb(this.dbClient);
    }

    closeDb() {
        this.dbClient.close();
    }

    async runMigrations() {
        this.app.log.info('Database open, migrating...');
        await migrate(this.drizzleDb, { migrationsFolder: env.DB_MIGRATIONS_FOLDER });
        this.app.log.info('Database migrated');
    }

    get db() {
        return this.drizzleDb;
    }
}

const databaseProvider: FastifyPluginCallback = (app, opts, done) => {
    const provider = new DatabaseProvider(app);

    app.decorate(decorator, provider);

    app.addHook('onClose', () => {
        app.log.info('Closing database...');
        provider.closeDb();
        app.log.info('Database closed');
    });

    done();
};

export default fp(databaseProvider, { name });

declare module 'fastify' {
    interface FastifyInstance {
        [decorator]: DatabaseProvider;
    }
}
