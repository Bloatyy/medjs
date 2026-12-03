import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/**
 * Root directory of the monorepo.
 *
 * The module lives at the same depth in the source tree (src/config) and in
 * the build output (dist/config), so four levels up is the repository root
 * in both cases.
 */
export const REPO_ROOT = resolve(here, '../../../..');

/**
 * Default directory of the local prescription storage.
 *
 * It sits outside every public directory of the front ends and outside the
 * API itself, so the documents can never be served as static files.
 */
export const DEFAULT_PRESCRIPTION_STORAGE_DIR = resolve(REPO_ROOT, 'storage/prescriptions');
