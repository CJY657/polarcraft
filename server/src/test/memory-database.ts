/**
 * In-memory MongoDB for interface tests
 * 接口测试用的内存 MongoDB
 *
 * A throwaway single-node replica set (transactions need one) wired into the
 * app's own connection module, so models run unmodified against it and never
 * touch the configured database.
 */

import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { closeDatabase, connectDatabase, getDb } from '../database/connection.js';

export interface MemoryDatabase {
  clear(): Promise<void>;
  stop(): Promise<void>;
}

export async function startMemoryDatabase(): Promise<MemoryDatabase> {
  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  await connectDatabase({ uri: replSet.getUri(), dbName: 'polariscope-test' });

  return {
    async clear() {
      for (const collection of await getDb().collections()) {
        await collection.deleteMany({});
      }
    },
    async stop() {
      await closeDatabase();
      await replSet.stop();
    },
  };
}
