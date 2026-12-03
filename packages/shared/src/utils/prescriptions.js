import {
  PRESCRIPTION_FILE_EXTENSIONS,
  PRESCRIPTION_FILE_TYPE_VALUES,
  PRESCRIPTION_MAX_FILE_SIZE_BYTES,
  PRESCRIPTION_STATUS_LABELS,
  PRESCRIPTION_STATUS_VALUES,
} from '../constants/prescriptions.js';

/** Returns true when the value is one of the controlled status values. */
export function isPrescriptionStatus(value) {
  return (
    typeof value === 'string' && (PRESCRIPTION_STATUS_VALUES).includes(value)
  );
}

/** Returns true when the value is one of the accepted MIME types. */
export function isPrescriptionFileType(value) {
  return (
    typeof value === 'string' && (PRESCRIPTION_FILE_TYPE_VALUES).includes(value)
  );
}

/** Readable label of a status. */
export function getPrescriptionStatusLabel(status) {
  return PRESCRIPTION_STATUS_LABELS[status];
}

/** Returns the lower case extension of a file name, including the dot. */
export function getFileExtension(fileName) {
  const dotIndex = fileName.lastIndexOf('.');

  if (dotIndex <= 0 || dotIndex === fileName.length - 1) {
    return '';
  }

  return fileName.slice(dotIndex).toLowerCase();
}

/** True when the extension belongs to one of the accepted formats. */
export function isAllowedPrescriptionExtension(fileName) {
  return (PRESCRIPTION_FILE_EXTENSIONS).includes(getFileExtension(fileName));
}

/** Formats a byte count for humans, for example 1.4 MB. */
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '—';
  }

  if (bytes < 1024) {
    return bytes + ' B';
  }

  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return (Math.round(value * 10) / 10).toString() + ' ' + units[unitIndex];
}

/** The maximum upload size as a readable label. */
export function getMaxUploadSizeLabel() {
  return formatFileSize(PRESCRIPTION_MAX_FILE_SIZE_BYTES);
}

/**
 * Checks a file in the browser before it is uploaded.
 *
 * The API validates everything again -- this check only saves the customer a
 * round trip and gives immediate feedback.
 */
export function checkPrescriptionFile(file) {
  const issues = [];

  if (!isAllowedPrescriptionExtension(file.name)) {
    issues.push('Upload a PDF, JPEG or PNG file.');
  }

  if (!isPrescriptionFileType(file.type)) {
    issues.push('The file type is not supported. Use PDF, JPEG or PNG.');
  }

  if (file.size <= 0) {
    issues.push('The selected file is empty.');
  } else if (file.size > PRESCRIPTION_MAX_FILE_SIZE_BYTES) {
    issues.push('The file is larger than ' + getMaxUploadSizeLabel() + '.');
  }

  return { valid: issues.length === 0, issues };
}
