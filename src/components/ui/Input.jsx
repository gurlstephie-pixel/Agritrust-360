// Agritrust 360/src/components/ui/Input.jsx

/** Labeled form field: input, select, or textarea */
export default function Input({
  label,
  type = 'text',
  as = 'input',   // 'input' | 'select' | 'textarea'
  value,
  onChange,
  placeholder,
  error,
  required,
  disabled,
  options = [],   // for select
  rows = 3,       // for textarea
  style,
  inputStyle,
  className = '',
  children,
}) {
  const id = label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className={`field ${className}`} style={style}>
      {label && (
        <label className="label" htmlFor={id}>
          {label}{required && <span style={{ color: 'var(--accent)', marginLeft: 2 }}>*</span>}
        </label>
      )}

      {as === 'select' ? (
        <select id={id} className={`input${error ? ' error' : ''}`} value={value}
          onChange={onChange} disabled={disabled} style={inputStyle}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map(opt => (
            <option key={opt.value ?? opt} value={opt.value ?? opt}>
              {opt.label ?? opt}
            </option>
          ))}
          {children}
        </select>
      ) : as === 'textarea' ? (
        <textarea id={id} className={`input${error ? ' error' : ''}`}
          value={value} onChange={onChange} placeholder={placeholder}
          disabled={disabled} rows={rows} style={inputStyle} />
      ) : (
        <input id={id} type={type} className={`input${error ? ' error' : ''}`}
          value={value} onChange={onChange} placeholder={placeholder}
          disabled={disabled} required={required} style={inputStyle} />
      )}

      {error && <div className="field-error">{error}</div>}
    </div>
  )
}