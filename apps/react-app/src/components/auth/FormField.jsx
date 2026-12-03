

/**
 * A labelled form field with a validation message.
 *
 * The label is always linked to the input, the error message is announced
 * through role="alert" and the input points at the message through
 * aria-describedby, so a screen reader reads the reason of a failure.
 */
export function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  autoComplete,
  required = false,
  disabled = false,
  inputMode,
  maxLength,
  placeholder,
}) {
  const describedBy = [hint ? id + '-hint' : null, error ? id + '-error' : null]
    .filter(Boolean)
    .join(' ');

  const handleChange = (event) => {
    onChange(event.target.value);
  };

  return (
    <div className="mc-form-field" data-required={required ? 'true' : undefined}>
      <label className="mc-form-field__label" htmlFor={id}>
        {label}
      </label>

      <div className={'mc-field' + (error ? ' mc-field--invalid' : '')}>
        <input
          id={id}
          className="mc-field__input"
          type={type}
          value={value}
          onChange={handleChange}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          inputMode={inputMode}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy.length > 0 ? describedBy : undefined}
        />
      </div>

      {hint ? (
        <p className="mc-form-field__hint" id={id + '-hint'}>
          {hint}
        </p>
      ) : null}

      {error ? (
        <p className="mc-form-field__error" id={id + '-error'} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
