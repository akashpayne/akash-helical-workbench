import { PrismaClient } from '../generated/prisma';
import { PrismaPg } from '@prisma/adapter-pg';

export function createPrismaAdapter() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }
  return new PrismaPg({ connectionString });
}

export function createPrismaClient(options?: { log?: ('error' | 'warn' | 'info' | 'query')[] }) {
  const adapter = createPrismaAdapter();
  return new PrismaClient({
    adapter,
    log: options?.log ?? (process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error']),
  });
}
