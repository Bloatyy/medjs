/**
 * Small but genuine document fixtures.
 *
 * The bytes carry the real magic number of their format, so the API accepts
 * them exactly like a document a customer would upload.
 */

/** A minimal but valid PDF. */
export const PDF_FIXTURE = Buffer.concat([
  Buffer.from('%PDF-1.7\n', 'utf8'),
  Buffer.from('1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< >>\n%%EOF\n', 'utf8'),
]);

/** A JPEG start of image marker followed by arbitrary content. */
export const JPEG_FIXTURE = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
  Buffer.from('JFIF-medicare-fixture', 'utf8'),
]);

/** The PNG signature followed by arbitrary content. */
export const PNG_FIXTURE = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from('medicare-png-fixture', 'utf8'),
]);

/** Content that matches no supported format. */
export const EXECUTABLE_FIXTURE = Buffer.from('#!/bin/sh\necho owned\n', 'utf8');
