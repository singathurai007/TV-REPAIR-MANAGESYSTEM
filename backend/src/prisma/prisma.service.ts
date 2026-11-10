import 'dotenv/config';

import {
    Injectable,
    OnModuleInit,
    OnModuleDestroy,
} from '@nestjs/common';

import { Pool, types } from 'pg';

types.setTypeParser(1114, (str: string) => new Date(str.replace(' ', 'T') + 'Z'));
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
    extends PrismaClient
    implements OnModuleInit, OnModuleDestroy {
    constructor() {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
            console.warn(
                '⚠️  [PrismaService] DATABASE_URL is not defined in environment variables or backend/.env! Database queries will fail.',
            );
        }

        const pool = new Pool({
            connectionString,
        });

        const adapter = new PrismaPg(pool);

        super({ adapter });
    }

    async onModuleInit() {
        if (!process.env.DATABASE_URL) {
            console.error(
                '❌ [PrismaService] Failed to initialize: DATABASE_URL is missing in backend/.env',
            );
        }
        await this.$connect();
    }

    async onModuleDestroy() {
        await this.$disconnect();
    }
}