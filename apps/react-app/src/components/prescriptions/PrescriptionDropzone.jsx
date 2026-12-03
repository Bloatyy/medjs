import { useId, useRef, useState } from 'react';
import { FileText, UploadCloud } from 'lucide-react';

import { getMaxUploadSizeLabel } from '@medicare/shared';

/**
 * The file picker of the prescription upload.
 *
 * The control is a real file input, so it works with the keyboard and with
 * a screen reader. The drop area is an enhancement on top of it: dropping a
 * file fills the same input.
 */
export function PrescriptionDropzone({
  file,
  onFileChange,
  disabled = false,
  error,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleChange = (event) => {
    onFileChange(event.target.files?.[0] ?? null);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);

    if (disabled) {
      return;
    }

    const dropped = event.dataTransfer?.files?.[0] ?? null;

    if (dropped) {
      onFileChange(dropped);
    }
  };

  return (
    <div className="mc-upload">
      <div
        className={
          'mc-dropzone' +
          (isDragging ? ' mc-dropzone--active' : '') +
          (error ? ' mc-dropzone--invalid' : '')
        }
        onDragOver={(event) => {
          event.preventDefault();

          if (!disabled) {
            setIsDragging(true);
          }
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        data-testid="prescription-dropzone"
      >
        <UploadCloud size={28} aria-hidden="true" />

        <p className="mc-dropzone__title">Drag your prescription here</p>
        <p className="mc-dropzone__hint">PDF, JPEG or PNG, up to {getMaxUploadSizeLabel()}.</p>

        <label className="mc-dropzone__label" htmlFor={inputId}>
          {file ? 'Choose a different file' : 'Choose a file'}
        </label>

        <input
          ref={inputRef}
          id={inputId}
          className="mc-visually-hidden"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleChange}
          disabled={disabled}
        />
      </div>

      {file ? (
        <div className="mc-upload__selection">
          <FileText size={18} aria-hidden="true" />
          <span className="mc-upload__name">{file.name}</span>
          <button
            className="mc-upload__clear"
            type="button"
            onClick={() => onFileChange(null)}
            disabled={disabled}
          >
            Remove
          </button>
        </div>
      ) : null}

      {error ? (
        <p className="mc-form-field__error" role="alert">
          {error}
        </p>
      ) : null}

      <p className="mc-form-note">
        Your document is stored privately. Only you and the reviewing pharmacist can open it.
      </p>
    </div>
  );
}
