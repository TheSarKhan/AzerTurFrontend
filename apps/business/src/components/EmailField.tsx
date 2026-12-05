import { Field, Input } from '@aztrip/ui';
import { useEffect, useRef, useState } from 'react';
import { EMAIL_HINT, emailIssue, emailSuggestion } from '../lib/email';

/**
 * The one e-mail input of the panel: warns about a malformed address as soon as the user leaves the field (or presses
 * save), and asks "did you mean ...?" for a mistyped well-known domain. Forms still check emailIssue before sending.
 */
export function EmailField({ value, onChange, error, required, readOnly, autoComplete }: {
  value: string; onChange: (value: string) => void; error?: string; required?: boolean; readOnly?: boolean; autoComplete?: string;
}) {
  const [touched, setTouched] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  // pressing Enter submits without leaving the field, so a submit counts as leaving it too
  useEffect(() => {
    const form = wrap.current?.closest('form');
    const on = () => setTouched(true);
    form?.addEventListener('submit', on);
    return () => form?.removeEventListener('submit', on);
  }, []);
  const issue = emailIssue(value);
  // a format error coming from the form disappears by itself once the address is fixed
  const shown = issue && (touched || error) ? issue : error === EMAIL_HINT ? undefined : error;
  const suggestion = !issue && !readOnly ? emailSuggestion(value) : null;
  return (
    <div ref={wrap} onBlur={() => setTouched(true)}>
      <Field label="E-poçt" error={shown} required={required}>
        <Input type="email" inputMode="email" spellCheck={false} autoCapitalize="none" autoComplete={autoComplete} value={value} readOnly={readOnly} onChange={(e) => onChange(e.target.value)} />
      </Field>
      {suggestion && (
        <p className="type-caption mt-1 text-[#92400E]" role="status">
          Bəlkə{' '}
          <button type="button" className="font-semibold underline" onClick={() => onChange(suggestion)}>
            {suggestion}
          </button>{' '}
          nəzərdə tutursunuz?
        </p>
      )}
    </div>
  );
}
