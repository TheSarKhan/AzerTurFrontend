import { errorMessage } from '@aztrip/api';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Building2, Cake, Globe, Link2, Lock, Mail, MonitorSmartphone, Pencil, Phone, Trash2, Upload, UserRound, Users, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { api, AUTH, fileUrl, P } from '../lib/api';
import { fieldErrors, phoneIssue } from '../lib/form';
import { dateLong } from '../lib/format';
import type { Me } from '../lib/types';
import { DateField, dayFromToday } from './DateField';
import { Flag } from './Flag';
import { GoogleButton } from './GoogleButton';
import { PhotoEditor } from './PhotoEditor';
import { Picker } from './Picker';

type Editing = 'details' | 'phone' | 'password' | 'devices' | 'setPassword' | null;
const GENDERS = { MALE: 'Kişi', FEMALE: 'Qadın' };

/** The profile page: sign-in settings first, then what the customer tells about themselves. */
export function AccountProfile() {
  const { me } = useAuth();
  const [editing, setEditing] = useState<Editing>(null);
  const [notice, setNotice] = useState('');
  if (!me) return null;
  const u = me.user;
  const open = (what: Editing) => {
    setNotice('');
    setEditing(what);
  };
  const done = (text: string) => {
    setEditing(null);
    setNotice(text);
  };
  const close = () => setEditing(null);

  return (
    <>
      {notice && <p className="me-notice" role="status">{notice}</p>}

      <section className="me-card me-section">
        <h2>Hesab təhlükəsizliyi</h2>
        <div className="me-tiles">
          <Tile icon={Mail} label="E-poçt" value={u.email} />
          <Tile icon={Phone} label="Telefon nömrəsi" value={u.phone}>
            {u.phone
              ? <button type="button" className="me-link" onClick={() => open('phone')}>Yenilə</button>
              : <button type="button" className="me-button" onClick={() => open('phone')}>Əlavə et</button>}
          </Tile>
          <Tile icon={Lock} label="Parol" value={u.hasPassword ? '********' : 'Google ilə daxil olursan'}>
            {u.hasPassword
              ? <button type="button" className="me-link" onClick={() => open('password')}>Yenilə</button>
              : <button type="button" className="me-button" onClick={() => open('setPassword')}>Parol təyin et</button>}
          </Tile>
          <Tile icon={MonitorSmartphone} label="Cihazlar" value="Bütün cihazlarda hesabdan çıx">
            <button type="button" className="me-link" onClick={() => open('devices')}>Çıxış et</button>
          </Tile>
          <GoogleTile linked={!!u.googleLinked} onConnected={() => done('Google hesabı bağlandı.')} />
        </div>
      </section>

      {(!u.fullName || !u.birthDate) && (
        <section className="me-card me-section me-prompt">
          <h2>Profilini tamamla</h2>
          <p>Adını və doğum tarixini şəxsiyyət vəsiqəndəki kimi əlavə et.</p>
          <div>
            <span>Ad və soyad<br />Doğum tarixi</span>
            <button type="button" className="me-button" onClick={() => open('details')}>Doldur</button>
          </div>
        </section>
      )}

      <section className="me-card me-section">
        <div className="me-section-head">
          <h2>Şəxsi məlumatlar</h2>
          <button type="button" className="me-link" onClick={() => open('details')}><Pencil size={15} aria-hidden="true" />Düzəlt</button>
        </div>
        <div className="me-tiles">
          <PhotoTile />
          <Tile icon={UserRound} label="Ad və soyad" value={u.fullName} />
          <Tile icon={Cake} label="Doğum tarixi" value={u.birthDate ? dateLong(u.birthDate) : null} />
          <Tile icon={Users} label="Cins" value={u.gender ? GENDERS[u.gender] : null} />
          <Tile icon={Globe} label="Ölkə" value={u.country} />
          <Tile icon={Building2} label="Şəhər" value={u.city} />
        </div>
      </section>

      {editing === 'details' && <DetailsDialog user={u} onClose={close} onDone={() => done('Məlumatlar saxlanıldı.')} />}
      {editing === 'phone' && <PhoneDialog user={u} onClose={close} onDone={() => done('Telefon nömrəsi saxlanıldı.')} />}
      {editing === 'password' && <PasswordDialog email={u.email} onClose={close} onDone={() => done('Parol dəyişdirildi.')} />}
      {editing === 'devices' && <DevicesDialog onClose={close} />}
      {editing === 'setPassword' && <SetPasswordDialog email={u.email} onClose={close} onDone={() => done('Parol linki e-poçtuna göndərildi.')} />}
    </>
  );
}

function Tile({ icon: Icon, label, value, children }: { icon: LucideIcon; label: string; value: string | null | undefined; children?: ReactNode }) {
  return (
    <div className="me-tile">
      <div>
        <span><Icon size={16} aria-hidden="true" />{label}</span>
        <strong>{value || '-'}</strong>
      </div>
      {children}
    </div>
  );
}

/** Once connected, a Google account stays connected. */
function GoogleTile({ linked, onConnected }: { linked: boolean; onConnected: () => void }) {
  const { reload } = useAuth();
  const connect = useMutation({
    mutationFn: (credential: string) => api.post(`${AUTH}/google/link`, { credential }),
    onSuccess: async () => {
      await reload();
      onConnected();
    },
  });
  return (
    <Tile icon={Link2} label="Google hesabı" value={linked ? 'Bağlıdır' : 'Bağlı deyil'}>
      {!linked && (
        <div className="me-google">
          {/* Google's own button: it appears only when the server has a client id */}
          <GoogleButton compact onCredential={(credential) => connect.mutate(credential)} />
          {connect.error && <em role="alert">{errorMessage(connect.error)}</em>}
        </div>
      )}
    </Tile>
  );
}

/** An account that came from Google sets its first password through a link in the letter, which proves the address again. */
function SetPasswordDialog({ email, onClose, onDone }: { email: string; onClose: () => void; onDone: () => void }) {
  const send = useMutation({ mutationFn: () => api.post(`${AUTH}/forgot-password`, { email }), onSuccess: onDone });
  return (
    <Dialog title="Parol təyin et" action="Link göndər" busy={send.isPending} error={send.error ? errorMessage(send.error) : null} onClose={onClose} onSubmit={() => send.mutate()}>
      <p>{email} ünvanına 15 dəqiqə etibarlı link göndərəcəyik. Parol təyin edəndən sonra həm parolla, həm Google ilə daxil ola bilərsən.</p>
    </Dialog>
  );
}

/** A chosen file opens in the editor first; only what the customer framed there is uploaded. */
function PhotoTile() {
  const { me, reload } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const change = useMutation({
    mutationFn: async (picture: Blob | null) => {
      if (!picture) return api.delete(`${AUTH}/avatar`);
      const form = new FormData();
      form.append('file', picture, 'avatar.jpg');
      return api.upload(`${AUTH}/avatar`, form);
    },
    onSuccess: () => reload(),
  });
  const url = fileUrl(me?.user.avatarFileId);
  return (
    <div className="me-tile">
      <div className="me-tile-photo">
        <Avatar />
        <div>
          <span>Profil şəkli</span>
          {change.error && <em role="alert">{errorMessage(change.error)}</em>}
        </div>
      </div>
      <div className="me-tile-actions">
        <label className={'me-icon me-pick' + (change.isPending ? ' busy' : '')} title={url ? 'Şəkli dəyiş' : 'Şəkil yüklə'}>
          {url ? <Pencil size={17} aria-hidden="true" /> : <Upload size={17} aria-hidden="true" />}
          <input
            type="file"
            aria-label={url ? 'Şəkli dəyiş' : 'Şəkil yüklə'}
            accept="image/jpeg,image/png,image/webp"
            disabled={change.isPending}
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = ''; // so the same file can be picked again
              if (chosen) setFile(chosen);
            }}
          />
        </label>
        {url && (
          <button type="button" className="me-icon me-danger" aria-label="Şəkli sil" title="Şəkli sil" disabled={change.isPending} onClick={() => change.mutate(null)}>
            <Trash2 size={17} aria-hidden="true" />
          </button>
        )}
      </div>
      {file && (
        <PhotoEditor
          file={file}
          onCancel={() => setFile(null)}
          onDone={(picture) => {
            setFile(null);
            change.mutate(picture);
          }}
        />
      )}
    </div>
  );
}

/** The profile photo, or the first letter of the name until there is one. */
export function Avatar() {
  const { me } = useAuth();
  const url = fileUrl(me?.user.avatarFileId);
  return (
    <span className="me-thumb" aria-hidden="true">
      {url ? <img src={url} alt="" /> : (me?.user.fullName || me?.user.email || '?').charAt(0).toLocaleUpperCase('az')}
    </span>
  );
}

function Dialog({ title, action, busy, error, onClose, onSubmit, children }: {
  title: string; action: string; busy: boolean; error?: string | null; onClose: () => void; onSubmit: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="me-dialog" aria-label={title} onClose={onClose}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <h2>{title}</h2>
        {children}
        {error && <p className="flow-error" role="alert">{error}</p>}
        <div className="me-dialog-actions">
          <button type="button" className="me-cancel" onClick={onClose}>Ləğv et</button>
          <button className="me-button" disabled={busy}>{busy ? 'Gözlə...' : action}</button>
        </div>
      </form>
    </dialog>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="me-field">
      {label}
      {children}
      {error && <span className="form-error">{error}</span>}
    </label>
  );
}

/** The server replaces the whole set of details, so every save sends the current ones plus the change. */
function useSaveDetails(user: Me['user'], onDone: () => void) {
  const { reload } = useAuth();
  return useMutation({
    mutationFn: (change: Partial<Me['user']>) => {
      const { fullName, phone, birthDate, gender, country, city } = { ...user, ...change };
      return api.put(`${AUTH}/details`, { fullName, phone, birthDate, gender, country, city });
    },
    onSuccess: async () => {
      await reload();
      onDone();
    },
  });
}

function DetailsDialog({ user, onClose, onDone }: { user: Me['user']; onClose: () => void; onDone: () => void }) {
  const [v, setV] = useState({
    fullName: user.fullName ?? '', birthDate: user.birthDate ?? '', gender: user.gender ?? '', country: user.country ?? '', city: user.city ?? '',
  });
  const [missing, setMissing] = useState(false);
  const [badDate, setBadDate] = useState({ typed: false, shown: false });
  const save = useSaveDetails(user, onDone);
  const errors = fieldErrors(save.error);
  const places = usePlaces(v.country);
  const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [key]: e.target.value });
  return (
    <Dialog
      title="Şəxsi məlumatlar"
      action="Saxla"
      busy={save.isPending}
      error={save.error && !Object.keys(errors).length ? errorMessage(save.error) : null}
      onClose={onClose}
      onSubmit={() => {
        setMissing(!v.fullName.trim());
        setBadDate((d) => ({ ...d, shown: d.typed }));
        if (!v.fullName.trim() || badDate.typed) return;
        save.mutate({
          fullName: v.fullName.trim(), birthDate: v.birthDate || null, gender: (v.gender || null) as Me['user']['gender'],
          country: v.country.trim() || null, city: v.city.trim() || null,
        });
      }}
    >
      <Field label="Ad və soyad" error={missing ? 'Adını yaz' : errors.fullName}>
        <input value={v.fullName} onChange={set('fullName')} maxLength={160} autoComplete="name" />
      </Field>
      <div className="me-pair">
        <div className="me-field">
          <label htmlFor="birth-date">Doğum tarixi</label>
          <DateField
            id="birth-date"
            birthday
            max={dayFromToday(-1)}
            value={v.birthDate}
            onChange={(birthDate, unfinished) => {
              setV((current) => ({ ...current, birthDate }));
              setBadDate({ typed: unfinished, shown: false });
            }}
          />
          {(badDate.shown || errors.birthDate) && <span className="form-error">{badDate.shown ? 'Tarix düzgün deyil' : errors.birthDate}</span>}
        </div>
        <Field label="Cins">
          <select value={v.gender} onChange={set('gender')}>
            <option value="">Seçilməyib</option>
            <option value="MALE">{GENDERS.MALE}</option>
            <option value="FEMALE">{GENDERS.FEMALE}</option>
          </select>
        </Field>
        <Picker
          label="Ölkə"
          value={v.country}
          options={places.countries}
          loading={places.loadingCountries}
          placeholder={places.loadingCountries ? 'Yüklənir...' : 'Ölkəni seç'}
          icon={(name) => <Flag code={places.codeOf(name)} />}
          onPick={(country) => setV({ ...v, country, city: country === v.country ? v.city : '' })}
        />
        <Picker
          label="Şəhər"
          value={v.city}
          options={places.cities}
          loading={places.loadingCities}
          disabled={!places.code}
          placeholder={!places.code ? 'Əvvəlcə ölkəni seç' : places.loadingCities ? 'Yüklənir...' : 'Şəhəri seç'}
          onPick={(city) => setV({ ...v, city })}
        />
      </div>
      {places.failed && (
        <p className="flow-error" role="alert">
          Ölkə və şəhər siyahısı yüklənmədi. <button type="button" className="me-link" onClick={places.retry}>Yenidən cəhd et</button>
        </p>
      )}
    </Dialog>
  );
}

/** All countries, and the cities of the chosen one. */
function usePlaces(country: string) {
  const countries = useQuery({
    queryKey: ['geo', 'countries'],
    queryFn: () => api.get<{ code: string; name: string }[]>(`${P}/geo/countries`),
    staleTime: Infinity,
  });
  const codeOf = (name: string) => countries.data?.find((c) => c.name === name)?.code;
  const code = codeOf(country);
  const cities = useQuery({
    queryKey: ['geo', 'cities', code],
    queryFn: () => api.get<string[]>(`${P}/geo/cities`, { country: code }),
    enabled: !!code,
    staleTime: Infinity,
  });
  return {
    code,
    codeOf,
    countries: countries.data?.map((c) => c.name) ?? [],
    cities: cities.data ?? [],
    loadingCountries: countries.isLoading,
    loadingCities: cities.isLoading,
    failed: countries.isError || cities.isError,
    retry: () => void (countries.isError ? countries.refetch() : cities.refetch()),
  };
}

function PhoneDialog({ user, onClose, onDone }: { user: Me['user']; onClose: () => void; onDone: () => void }) {
  const [phone, setPhone] = useState(user.phone ?? '');
  const [issue, setIssue] = useState<string | null>(null);
  const save = useSaveDetails(user, onDone);
  const errors = fieldErrors(save.error);
  return (
    <Dialog
      title="Telefon nömrəsi"
      action="Saxla"
      busy={save.isPending}
      error={save.error && !errors.phone ? errorMessage(save.error) : null}
      onClose={onClose}
      onSubmit={() => {
        const found = phoneIssue(phone);
        setIssue(found);
        if (!found) save.mutate({ phone: phone.trim() || null });
      }}
    >
      <Field label="Əlaqə nömrəsi" error={issue ?? errors.phone}>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="+994 50 123 45 67" />
      </Field>
    </Dialog>
  );
}

/** Changing the password ends every session, so this one signs in again with the new password. */
function PasswordDialog({ email, onClose, onDone }: { email: string; onClose: () => void; onDone: () => void }) {
  const { login } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [weak, setWeak] = useState(false);
  const [noCurrent, setNoCurrent] = useState(false);
  const save = useMutation({
    mutationFn: async () => {
      await api.post(`${AUTH}/change-password`, { currentPassword: current, newPassword: next });
      await login(email, next);
    },
    onSuccess: onDone,
  });
  const errors = fieldErrors(save.error);
  return (
    <Dialog
      title="Parolu yenilə"
      action="Dəyiş"
      busy={save.isPending}
      error={save.error && !Object.keys(errors).length ? errorMessage(save.error) : null}
      onClose={onClose}
      onSubmit={() => {
        const ok = next.length >= 8 && /\p{L}/u.test(next) && /\d/.test(next);
        setWeak(!ok);
        setNoCurrent(!current);
        if (ok && current) save.mutate();
      }}
    >
      <Field label="Cari parol" error={noCurrent ? 'Cari parol tələb olunur' : errors.currentPassword}>
        <PasswordInput value={current} onChange={setCurrent} autoComplete="current-password" />
      </Field>
      <Field label="Yeni parol" error={weak ? 'Parol ən azı 8 simvol olmalı, hərf və rəqəm ehtiva etməlidir' : errors.newPassword}>
        <PasswordInput value={next} onChange={setNext} autoComplete="new-password" />
      </Field>
    </Dialog>
  );
}

function PasswordInput({ value, onChange, autoComplete }: { value: string; onChange: (value: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="me-password">
      <input type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} />
      <button type="button" className="me-link" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Gizlət' : 'Göstər'}</button>
    </span>
  );
}

function DevicesDialog({ onClose }: { onClose: () => void }) {
  const { logout } = useAuth();
  const nav = useNavigate();
  const leave = useMutation({
    mutationFn: async () => {
      await api.post(`${AUTH}/logout-all`);
      await logout();
    },
    onSuccess: () => nav('/'),
  });
  return (
    <Dialog title="Bütün cihazlardan çıxış" action="Çıxış et" busy={leave.isPending} error={leave.error ? errorMessage(leave.error) : null} onClose={onClose} onSubmit={() => leave.mutate()}>
      <p>Bu cihaz da daxil olmaqla, hesabın açıq olduğu hər yerdən çıxacaqsan.</p>
    </Dialog>
  );
}
