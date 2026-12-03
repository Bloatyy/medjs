const CREDENTIALS_PATTERN =
  /^(?<scheme>[a-zA-Z0-9+.-]+:\/\/)(?<user>[^:@/]+)(?::(?<password>[^@]*))?@/;
const CONNECTION_TARGET_PATTERN =
  /^(?<scheme>[a-zA-Z0-9+.-]+:\/\/)(?:[^@/]*@)?(?<host>[^/?#]*)(?<path>\/[^?#]*)?/;

/**
 * Removes the password from a connection string so it can safely be logged.
 *
 * `mongodb+srv://user:secret@cluster.mongodb.net/db` -> `mongodb+srv://user:***@cluster.mongodb.net/db`
 */
export function redactConnectionString(connectionString) {
  if (!connectionString) {
    return '';
  }

  return connectionString.replace(CREDENTIALS_PATTERN, (_match, scheme, user, password) => {
    const maskedPassword = password.length > 0 ? '***' : '';

    return `${scheme}${user}:${maskedPassword}@`;
  });
}

/**
 * Extracts the non sensitive parts of a MongoDB connection string so the
 * health endpoint can report *where* the API is connected to — never the
 * credentials used to get there.
 */
export function describeDatabaseTarget(connectionString) {
  if (!connectionString) {
    return {};
  }

  const match = CONNECTION_TARGET_PATTERN.exec(connectionString);
  const groups = match?.groups;

  if (!groups) {
    return {};
  }

  const host = groups.host;
  const name = (groups.path ?? '').replace(/^\//, '').split('?')[0] ?? '';

  return {
    ...(host ? { host } : {}),
    ...(name ? { name: decodeURIComponent(name) } : {}),
  };
}
