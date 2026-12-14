import { errorMessage } from '@aztrip/api';
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { api, AUTH } from '../lib/api';
import '../styles/auth-dialog.css';

/** Sends the confirmation letter again. A company account waiting for its letter is covered too. */
export function ResendLetter({ email, company, label = 'Məktubu yenidən göndər' }: { email: string; company?: boolean; label?: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  async function send() {
    setState('busy');
    setError(null);
    try {
      await api.post(`${AUTH}/verification-email`, { email });
      if (company) await api.post('/api/v1/business/auth/verification-email', { email });
      setState('sent');
    } catch (e) {
      setState('idle');
      setError(errorMessage(e));
    }
  }
  if (state === 'sent') return <p className="auth-resent" role="status">Məktub göndərildi. Gəlməsə, spam qovluğuna bax.</p>;
  return (
    <>
      <button type="button" className="auth-text auth-resend" disabled={state === 'busy'} onClick={send}>{state === 'busy' ? 'Göndərilir...' : label}</button>
      {error && <p className="auth-error" role="alert">{error}</p>}
    </>
  );
}

/** Shown to a signed-in customer whose address is not confirmed yet: nothing can be booked or asked for until it is. */
export function ConfirmEmail({ card }: { card?: boolean }) {
  const { me, reload } = useAuth();
  const [checked, setChecked] = useState(false);
  if (!me) return null;
  async function check() {
    setChecked(false);
    await reload();
    setChecked(true);
  }
  return (
    <section className={card ? 'confirm-email confirm-card' : 'confirm-email'}>
      <MailCheck size={card ? 24 : 40} aria-hidden="true" />
      <div>
        {card ? <h2>E-poçtunu təsdiqlə</h2> : <h1>E-poçtunu təsdiqlə</h1>}
        <p>Rezervasiya və sorğu göndərmək üçün <strong>{me.user.email}</strong> ünvanına gələn keçidə toxun.</p>
        <div className="confirm-actions">
          <ResendLetter email={me.user.email} />
          <button type="button" className="auth-text" onClick={() => void check()}>Təsdiqlədim</button>
        </div>
        {checked && !me.user.emailVerified && <p className="auth-error" role="alert">Hələ təsdiqlənməyib.</p>}
      </div>
    </section>
  );
}
