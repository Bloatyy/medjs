import { describe, expect, it } from 'vitest';
import { describeDatabaseTarget, redactConnectionString } from '../src/utils/redact.js';

describe('redactConnectionString', () => {
  it('masks the password of a connection string', () => {
    const redacted = redactConnectionString('mongodb+srv://user:secret@cluster.mongodb.net/db');

    expect(redacted).toBe('mongodb+srv://user:***@cluster.mongodb.net/db');
    expect(redacted).not.toContain('secret');
  });

  it('keeps user names but never passwords', () => {
    const redacted = redactConnectionString('mongodb://admin:hunter2@127.0.0.1:27017/medicare');

    expect(redacted).toContain('admin');
    expect(redacted).not.toContain('hunter2');
  });

  it('handles an empty string', () => {
    expect(redactConnectionString('')).toBe('');
  });
});

describe('describeDatabaseTarget', () => {
  it('extracts host and database name', () => {
    const target = describeDatabaseTarget('mongodb://127.0.0.1:27017/medicare-plus');

    expect(target.host).toBe('127.0.0.1:27017');
    expect(target.name).toBe('medicare-plus');
  });

  it('never exposes credentials', () => {
    const target = describeDatabaseTarget('mongodb+srv://user:secret@cluster.mongodb.net/medicare');

    expect(JSON.stringify(target)).not.toContain('secret');
  });
});
