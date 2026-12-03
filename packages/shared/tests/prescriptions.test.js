import { describe, expect, it } from 'vitest';
import {
  checkPrescriptionFile,
  formatFileSize,
  getFileExtension,
  getMaxUploadSizeLabel,
  getPrescriptionStatusLabel,
  isAllowedPrescriptionExtension,
  isPrescriptionFileType,
  isPrescriptionStatus,
} from '../src/utils/prescriptions.js';
import {
  PRESCRIPTION_MAX_FILE_SIZE_BYTES,
  PRESCRIPTION_STATUS_VALUES,
} from '../src/constants/prescriptions.js';

describe('prescription status helpers', () => {
  it('accepts only the controlled status values', () => {
    for (const status of PRESCRIPTION_STATUS_VALUES) {
      expect(isPrescriptionStatus(status)).toBe(true);
    }

    expect(isPrescriptionStatus('submitted')).toBe(false);
    expect(isPrescriptionStatus('approved ')).toBe(false);
    expect(isPrescriptionStatus(null)).toBe(false);
    expect(isPrescriptionStatus(42)).toBe(false);
  });

  it('labels every status', () => {
    expect(getPrescriptionStatusLabel('pending')).toBe('Awaiting review');
    expect(getPrescriptionStatusLabel('approved')).toBe('Approved');
    expect(getPrescriptionStatusLabel('rejected')).toBe('Rejected');
  });
});

describe('prescription file helpers', () => {
  it('accepts only the three supported MIME types', () => {
    expect(isPrescriptionFileType('application/pdf')).toBe(true);
    expect(isPrescriptionFileType('image/jpeg')).toBe(true);
    expect(isPrescriptionFileType('image/png')).toBe(true);
    expect(isPrescriptionFileType('image/gif')).toBe(false);
    expect(isPrescriptionFileType('application/x-msdownload')).toBe(false);
    expect(isPrescriptionFileType(undefined)).toBe(false);
  });

  it('reads the extension of a file name', () => {
    expect(getFileExtension('prescription.PDF')).toBe('.pdf');
    expect(getFileExtension('scan.jpeg')).toBe('.jpeg');
    expect(getFileExtension('noextension')).toBe('');
    expect(getFileExtension('.hidden')).toBe('');
    expect(getFileExtension('trailing.')).toBe('');
  });

  it('accepts only the allowed extensions', () => {
    expect(isAllowedPrescriptionExtension('prescription.pdf')).toBe(true);
    expect(isAllowedPrescriptionExtension('scan.JPG')).toBe(true);
    expect(isAllowedPrescriptionExtension('scan.jpeg')).toBe(true);
    expect(isAllowedPrescriptionExtension('scan.png')).toBe(true);
    expect(isAllowedPrescriptionExtension('payload.exe')).toBe(false);
    expect(isAllowedPrescriptionExtension('prescription.pdf.exe')).toBe(false);
    expect(isAllowedPrescriptionExtension('prescription')).toBe(false);
  });

  it('formats a byte count', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5 MB');
    expect(formatFileSize(-1)).toBe('—');
  });

  it('exposes the maximum upload size as a label', () => {
    expect(getMaxUploadSizeLabel()).toBe('5 MB');
  });
});

describe('checkPrescriptionFile', () => {
  it('accepts a PDF inside the size limit', () => {
    const result = checkPrescriptionFile({
      name: 'prescription.pdf',
      type: 'application/pdf',
      size: 120_000,
    });

    expect(result.valid).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it('accepts a JPEG and a PNG', () => {
    expect(
      checkPrescriptionFile({ name: 'scan.jpg', type: 'image/jpeg', size: 2_000 }).valid,
    ).toBe(true);
    expect(
      checkPrescriptionFile({ name: 'scan.png', type: 'image/png', size: 2_000 }).valid,
    ).toBe(true);
  });

  it('rejects an unsupported extension', () => {
    const result = checkPrescriptionFile({
      name: 'payload.exe',
      type: 'application/octet-stream',
      size: 1_000,
    });

    expect(result.valid).toBe(false);
    expect(result.issues).toContain('Upload a PDF, JPEG or PNG file.');
  });

  it('rejects a file that is too large', () => {
    const result = checkPrescriptionFile({
      name: 'prescription.pdf',
      type: 'application/pdf',
      size: PRESCRIPTION_MAX_FILE_SIZE_BYTES + 1,
    });

    expect(result.valid).toBe(false);
    expect(result.issues).toContain('The file is larger than 5 MB.');
  });

  it('rejects an empty file', () => {
    const result = checkPrescriptionFile({
      name: 'prescription.pdf',
      type: 'application/pdf',
      size: 0,
    });

    expect(result.valid).toBe(false);
    expect(result.issues).toContain('The selected file is empty.');
  });
});
