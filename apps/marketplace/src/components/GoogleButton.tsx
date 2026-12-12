import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { api, AUTH } from '../lib/api';

interface GoogleId {
  initialize: (options: { client_id: string; callback: (response: { credential: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let script: Promise<GoogleId> | null = null;
/** Google's script is loaded only when the sign-in window needs it. */
function loadGoogle() {
  script ??= new Promise<GoogleId>((resolve, reject) => {
    const el = document.createElement('script');
    el.src = 'https://accounts.google.com/gsi/client';
    el.async = true;
    el.onload = () => (window.google ? resolve(window.google.accounts.id) : reject(new Error('google')));
    el.onerror = () => {
      script = null; // offline or blocked: try again next time
      el.remove();
      reject(new Error('google'));
    };
    document.head.appendChild(el);
  });
  return script;
}

/** "Continue with Google". Renders nothing until the server has a Google client id. */
export function GoogleButton({ onCredential, compact }: { onCredential: (credential: string) => void; compact?: boolean }) {
  const config = useQuery({ queryKey: ['auth', 'google'], queryFn: () => api.get<{ clientId: string }>(`${AUTH}/google`), staleTime: Infinity, retry: false });
  const clientId = config.data?.clientId;
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef(onCredential);
  latest.current = onCredential;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!clientId) return;
    let gone = false;
    loadGoogle().then(
      (id) => {
        if (gone || !box.current) return;
        id.initialize({ client_id: clientId, callback: (r) => latest.current(r.credential) });
        box.current.replaceChildren();
        id.renderButton(box.current, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', locale: 'az', width: Math.min(box.current.clientWidth, 400) });
      },
      () => !gone && setFailed(true),
    );
    return () => {
      gone = true;
    };
  }, [clientId]);

  if (!clientId || failed) return null;
  // the profile page wants the button alone, without the "or" divider of the sign-in window
  if (compact) return <div className="auth-google" ref={box} />;
  return (
    <div className="auth-social">
      <div className="auth-or"><span>və ya</span></div>
      <div className="auth-google" ref={box} />
    </div>
  );
}
