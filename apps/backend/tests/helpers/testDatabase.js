import { describeDatabaseTarget } from '@medicare/shared';

/**
 * Refuses to run against a database that is not clearly a test database.
 *
 * The integration suites drop their database when they finish, so they must
 * never point at a development or production database.
 */
export function assertSafeTestDatabase(uri) {
  const name = describeDatabaseTarget(uri).name ?? '';

  if (!/test/i.test(name)) {
    throw new Error(
      'MONGODB_TEST_URI must point at a database whose name contains "test"; refusing to touch "' +
        name +
        '".',
    );
  }
}

/**
 * Derives a dedicated database for one suite.
 *
 * Every suite gets its own database so the suites can run in parallel
 * without one of them dropping the collections of another one.
 */
export function withTestDatabaseSuffix(uri, suffix) {
  const name = describeDatabaseTarget(uri).name ?? '';

  if (name.length === 0) {
    throw new Error('MONGODB_TEST_URI does not contain a database name.');
  }

  return uri.replace(name, name + '-' + suffix);
}
