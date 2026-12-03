/** Returns true when the value is a string with at least one non-space character. */
export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Pragmatic email check — good enough for form level validation. */
export function isValidEmail(value) {
  if (!isNonEmptyString(value)) {
    return false;
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/** Returns true when the value looks like a MongoDB connection string. */
export function isMongoConnectionString(value) {
  if (!isNonEmptyString(value)) {
    return false;
  }

  return /^mongodb(\+srv)?:\/\//.test(value.trim());
}
