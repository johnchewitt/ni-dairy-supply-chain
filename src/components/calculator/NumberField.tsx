import { useId } from 'react';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  hint?: string | undefined;
  placeholder?: string | undefined;
}

/** A labelled number box. Text input, so that commas can be typed and phones show a number pad. */
export function NumberField({ label, value, onChange, error, hint, placeholder }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="calc__field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id} type="text" inputMode="decimal" autoComplete="off" value={value} placeholder={placeholder}
        aria-invalid={Boolean(error)} aria-describedby={note ? `${id}-note` : undefined}
        onChange={(e) => onChange(e.target.value)} onFocus={(e) => e.target.select()}
      />
      {note && <small id={`${id}-note`} data-error={Boolean(error)}>{note}</small>}
    </div>
  );
}
