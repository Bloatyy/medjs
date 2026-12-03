import mongoose from 'mongoose';
import { describeDatabaseTarget } from '@medicare/shared';

import { ensureIndexes } from '../models/index.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
  99: 'uninitialized',
};

/** Opens the MongoDB connection used by the API. */
export async function connectDatabase(connectionString) {
  mongoose.set('strictQuery', true);

  await mongoose.connect(connectionString, {
    serverSelectionTimeoutMS: 8000,
    autoIndex: false,
  });

  // Indexes are created explicitly because autoIndex is disabled, so the
  // catalogue is indexed the same way in development and in production.
  await ensureIndexes();
}

/** Closes the MongoDB connection gracefully. */
export async function disconnectDatabase() {
  await mongoose.disconnect();
}

/**
 * Reports the live connection state of the MongoDB driver.
 *
 * The status is read from the driver — it never assumes a connection exists
 * and never exposes the credentials of the connection string.
 */
export function getDatabaseStatus(connectionString) {
  const readyState = mongoose.connection.readyState;
  const status = {
    connected: readyState === 1,
    state: READY_STATE_LABELS[readyState] ?? 'unknown',
  };

  if (connectionString) {
    const target = describeDatabaseTarget(connectionString);

    if (target.host) {
      status.host = target.host;
    }

    if (target.name) {
      status.name = target.name;
    }
  }

  return status;
}

/**
 * Returns true only when the driver reports an open connection.
 *
 * Routes use this to fail fast with a clear 503 instead of letting a query
 * hang while the driver tries to reconnect.
 */
export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * The answer of the transaction support of the deployment.
 *
 * It is cached, because the topology of the deployment cannot change while
 * the process runs.
 */
let transactionsSupported = null;

/**
 * True when the connected MongoDB deployment supports transactions.
 *
 * A transaction needs a replica set or a sharded cluster. A standalone
 * mongod - the local development database - refuses them, so the checkout
 * falls back to its compensating path there.
 */
export async function supportsTransactions() {
  if (transactionsSupported !== null) {
    return transactionsSupported;
  }

  const db = mongoose.connection.db;

  if (!db) {
    transactionsSupported = false;
    return false;
  }

  try {
    const info = (await db.admin().command({ hello: 1 }));

    transactionsSupported = Boolean(info.setName) || info.msg === 'isdbgrid';
  } catch {
    try {
      // MongoDB before 5.0 does not know the hello command.
      const info = (await db.admin().command({ ismaster: 1 }));

      transactionsSupported = Boolean(info.setName);
    } catch {
      transactionsSupported = false;
    }
  }

  return transactionsSupported;
}
