import { describe, expect, it } from 'vitest';

import { PRESCRIPTION_MAX_FILE_SIZE_BYTES } from '@medicare/shared';
import {
  sanitizeOriginalFileName,
  validatePrescriptionUpload,
} from '../src/services/prescriptionUpload.service.js';
import {
  detectPrescriptionFileType,
  getExtensionForMimeType,
  getMimeTypeForExtension,
} from '../src/services/fileSignature.js';
import {
  EXECUTABLE_FIXTURE,
  JPEG_FIXTURE,
  PDF_FIXTURE,
  PNG_FIXTURE,
} from './helpers/prescriptionFixtures.js';

/** Builds an upload the way the multipart middleware would. */
function upload(
  originalFileName,
  declaredMimeType,
  content,
) {
  return {
    originalFileName,
    declaredMimeType,
    content,
    size: content.byteLength,
  };
}

describe('file signatures', () => {
  it('detects the three supported formats', () => {
    expect(detectPrescriptionFileType(PDF_FIXTURE)).toBe('application/pdf');
    expect(detectPrescriptionFileType(JPEG_FIXTURE)).toBe('image/jpeg');
    expect(detectPrescriptionFileType(PNG_FIXTURE)).toBe('image/png');
  });

  it('returns null for content that matches no format', () => {
    expect(detectPrescriptionFileType(EXECUTABLE_FIXTURE)).toBeNull();
    expect(detectPrescriptionFileType(Buffer.alloc(0))).toBeNull();
  });

  it('maps the extensions onto the MIME types', () => {
    expect(getMimeTypeForExtension('.pdf')).toBe('application/pdf');
    expect(getMimeTypeForExtension('.JPG')).toBe('image/jpeg');
    expect(getMimeTypeForExtension('.jpeg')).toBe('image/jpeg');
    expect(getMimeTypeForExtension('.png')).toBe('image/png');
    expect(getMimeTypeForExtension('.exe')).toBeNull();
    expect(getExtensionForMimeType('application/pdf')).toBe('.pdf');
    expect(getExtensionForMimeType('image/jpeg')).toBe('.jpg');
    expect(getExtensionForMimeType('image/png')).toBe('.png');
  });
});

describe('sanitizeOriginalFileName', () => {
  it('removes the path of a file name', () => {
    expect(sanitizeOriginalFileName('../../etc/passwd')).toBe('passwd');
    expect(sanitizeOriginalFileName('C:\\Windows\\System32\\config.SAM')).toBe(
      'config.SAM',
    );
  });

  it('removes control characters and shell metacharacters', () => {
    expect(sanitizeOriginalFileName('pre\u0000scription\n.pdf')).toBe('prescription.pdf');
    expect(sanitizeOriginalFileName('a;rm -rf.pdf')).toBe('a_rm -rf.pdf');
  });

  it('never returns an empty name', () => {
    expect(sanitizeOriginalFileName('')).toBe('prescription');
    expect(sanitizeOriginalFileName('...')).toBe('prescription');
  });
});

describe('validatePrescriptionUpload', () => {
  it('accepts a valid PDF', () => {
    const result = validatePrescriptionUpload(
      upload('prescription.pdf', 'application/pdf', PDF_FIXTURE),
    );

    expect(result.mimeType).toBe('application/pdf');
    expect(result.fileSize).toBe(PDF_FIXTURE.byteLength);
    expect(result.extension).toBe('.pdf');
  });

  it('accepts a valid JPEG', () => {
    const result = validatePrescriptionUpload(
      upload('scan.jpeg', 'image/jpeg', JPEG_FIXTURE),
    );

    expect(result.mimeType).toBe('image/jpeg');
    expect(result.extension).toBe('.jpg');
  });

  it('accepts a valid PNG', () => {
    const result = validatePrescriptionUpload(
      upload('scan.png', 'image/png', PNG_FIXTURE),
    );

    expect(result.mimeType).toBe('image/png');
    expect(result.extension).toBe('.png');
  });

  it('refuses an unsupported extension', () => {
    expect(() =>
      validatePrescriptionUpload(upload('payload.exe', 'application/pdf', PDF_FIXTURE)),
    ).toThrowError(/PDF, JPEG or PNG/);
  });

  it('refuses an unsupported MIME type', () => {
    expect(() =>
      validatePrescriptionUpload(
        upload('prescription.pdf', 'application/x-msdownload', PDF_FIXTURE),
      ),
    ).toThrowError(/PDF, JPEG or PNG/);
  });

  it('refuses an extension that does not match the MIME type', () => {
    expect(() =>
      validatePrescriptionUpload(upload('prescription.pdf', 'image/png', PNG_FIXTURE)),
    ).toThrowError(/do not match/);
  });

  it('refuses a file whose content does not match its type', () => {
    expect(() =>
      validatePrescriptionUpload(
        upload('prescription.pdf', 'application/pdf', PNG_FIXTURE),
      ),
    ).toThrowError(/does not match/);
  });

  it('refuses content that matches no format at all', () => {
    expect(() =>
      validatePrescriptionUpload(
        upload('prescription.pdf', 'application/pdf', EXECUTABLE_FIXTURE),
      ),
    ).toThrowError(/not a valid/);
  });

  it('refuses an empty file', () => {
    expect(() =>
      validatePrescriptionUpload(upload('prescription.pdf', 'application/pdf', Buffer.alloc(0))),
    ).toThrowError(/empty/);
  });

  it('refuses a file that is larger than the maximum', () => {
    const oversized = Buffer.concat([
      PDF_FIXTURE,
      Buffer.alloc(PRESCRIPTION_MAX_FILE_SIZE_BYTES, 0x20),
    ]);

    expect(() =>
      validatePrescriptionUpload(
        upload('prescription.pdf', 'application/pdf', oversized),
      ),
    ).toThrowError(/larger than/);
  });
});
