import { useMutation, useQuery } from '@tanstack/react-query';
import { Facts } from '../components/Facts';
import { EMAIL_HINT, emailIssue, errorMessage } from '@aztrip/api';
import { Building2, ChevronRight, Hash, LogIn, Lock, Mail, Phone, SearchCheck, Send, UserRound, type LucideIcon, Scale } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { JoinField, JoinShell } from '../components/Join';
import { Crumb, Empty, useTitle } from '../components/ui';
import { api, P } from '../lib/api';
import { openAuth } from '../lib/authDialog';
import { fieldErrors, phoneIssue } from '../lib/form';

const FAQ: [string, string][] = [
  ['Rezervasiya necə işləyir?', 'Hesabınıza daxil olub tur üzrə sorğu göndərdikdən sonra şirkət məlumatları yoxlayır və sizinlə əlaqə saxlayır. Rezervasiya şirkət təsdiqlədikdən sonra dəqiqləşir.'],
  ['Onlayn ödəniş varmı?', 'İlkin mərhələdə ödəniş birbaşa şirkətə edilir; platformada onlayn ödəniş yoxdur.'],
  ['Fərdi səyahət üçün təklif ala bilərəm?', 'Səyahət sorğusu ilə tarix, istiqamət və istəklərinizi paylaşa bilərsiniz. Uyğun şirkətlər sizə təklif göndərir.'],
  ['Rezervasiyamı necə izləyə bilərəm?', 'Hesabınıza daxil olun: rezervasiyalarınız və onların vəziyyəti orada görünür.'],
  ['Ləğv şərtlərini harada görmək olar?', 'Ləğv və ödəniş şərtləri şirkət tərəfindən hər tur səhifəsində göstərilir.'],
];

export function AboutPage() {
  useTitle('Haqqımızda');
  return (
    <main className="shell page-content">
      <Crumb items={[['Haqqımızda']]} />
      <div className="extra-hero">
        <div>
          <h1>Səyahət üçün daha çox imkan</h1>
          <p>AzTrip səyahətçiləri və turizm şirkətlərini bir araya gətirən marketplace və biznes platformasıdır.</p>
          <Link className="primary" to="/tours">Səyahətləri kəşf et</Link>
        </div>
        <img src="/illustrations/hero-travel.webp" alt="" />
      </div>
    </main>
  );
}

export function FaqPage() {
  useTitle('Suallar');
  const remote = useQuery({ queryKey: ['faq'], queryFn: () => api.get<{ question: string; answer: string }[]>(`${P}/content/faq`, { audience: 'CUSTOMER' }) });
  const items: [string, string][] = remote.data && remote.data.length > 0 ? remote.data.map((x) => [x.question, x.answer]) : FAQ;
  return (
    <main className="shell page-content narrow-page">
      <Crumb items={[['Tez-tez verilən suallar']]} />
      <div className="extra-heading"><h1>Tez-tez verilən suallar</h1><p>Səyahət və rezervasiya haqqında əsas məlumatlar.</p></div>
      <div className="faq-list">
        {items.map(([q, a]) => (
          <details key={q}>
            <summary>{q}<ChevronRight size={18} /></summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </main>
  );
}

export function ContactPage() {
  useTitle('Əlaqə');
  const [f, setF] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const send = useMutation({
    mutationFn: () => api.post(`${P}/contact`, { name: f.name.trim(), email: f.email.trim() || undefined, phone: f.phone.trim() || undefined, subject: f.subject.trim(), message: f.message.trim() }),
    onError: (e) => setErrors(fieldErrors(e)),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!f.name.trim()) local.name = 'Ad tələb olunur';
    if (!f.email.trim() && !f.phone.trim()) local.email = 'E-poçt və ya telefon göstərin';
    else if (emailIssue(f.email)) local.email = EMAIL_HINT;
    if (f.phone && phoneIssue(f.phone)) local.phone = 'Telefon nömrəsi düzgün deyil';
    if (!f.subject.trim()) local.subject = 'Mövzu tələb olunur';
    if (!f.message.trim()) local.message = 'Mesaj tələb olunur';
    setErrors(local);
    if (Object.keys(local).length === 0) send.mutate();
  }
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <main className="shell page-content">
      <Crumb items={[['Əlaqə']]} />
      <div className="extra-form-layout">
        <div>
          <div className="extra-heading"><h1>Bizimlə əlaqə</h1><p>Sualını və ya təklifini bizimlə paylaş.</p></div>
          {send.isSuccess ? (
            <div className="inline-message"><strong>Mesajınız göndərildi</strong><p>Tezliklə sizinlə əlaqə saxlayacağıq.</p></div>
          ) : (
            <form className="request-form" onSubmit={submit} noValidate>
              <div className="form-columns">
                <label>Ad və soyad<input value={f.name} onChange={set('name')} />{errors.name && <span className="form-error">{errors.name}</span>}</label>
                <label>E-poçt<input type="email" value={f.email} onChange={set('email')} />{errors.email && <span className="form-error">{errors.email}</span>}</label>
                <label>Telefon<input type="tel" value={f.phone} onChange={set('phone')} />{errors.phone && <span className="form-error">{errors.phone}</span>}</label>
                <label>Mövzu<input value={f.subject} onChange={set('subject')} maxLength={200} />{errors.subject && <span className="form-error">{errors.subject}</span>}</label>
                <label className="wide">Mesaj<textarea value={f.message} onChange={set('message')} maxLength={4000} />{errors.message && <span className="form-error">{errors.message}</span>}</label>
              </div>
              {send.isError && !Object.keys(errors).length && <p className="flow-error" role="alert">{errorMessage(send.error)}</p>}
              <button className="primary" disabled={send.isPending}>{send.isPending ? 'Göndərilir...' : 'Mesajı göndər'}</button>
            </form>
          )}
        </div>
        <img src="/illustrations/travel-request.webp" alt="" />
      </div>
    </main>
  );
}

const LEGAL: Record<string, string> = { privacy: 'Məxfilik siyasəti', terms: 'İstifadə şərtləri', cancellation: 'Ləğv və geri qaytarma' };

/** The legal texts are written as light markdown: `## heading`, `- list item`, plain paragraphs and **bold** runs. */
function Rich({ text }: { text: string }) {
  const bold = (t: string) => t.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part));
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="legal-text">
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines[0]!.startsWith('## ')) return <div key={i}><h2>{lines[0]!.slice(3)}</h2>{lines.length > 1 && <Rich text={lines.slice(1).join('\n')} />}</div>;
        if (lines.every((l) => l.startsWith('- '))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{bold(l.slice(2))}</li>)}</ul>;
        return <p key={i}>{bold(b)}</p>;
      })}
    </div>
  );
}

export function LegalPage() {
  const { kind = '' } = useParams();
  const title = LEGAL[kind] ?? 'Hüquqi məlumat';
  useTitle(title);
  const page = useQuery({ queryKey: ['legal', kind], queryFn: () => api.get<{ title: string; body: string }>(`${P}/content/pages/LEGAL/${kind}`), retry: false });
  return (
    <main className="shell page-content narrow-page">
      <Crumb items={[[title]]} />
      <div className="extra-heading"><h1>{page.data?.title ?? title}</h1></div>
      {page.data ? <Rich text={page.data.body} /> : page.isLoading ? null : <div className="inline-message">Bu sənəd tezliklə əlavə olunacaq. Suallarınız üçün <Link to="/contact" style={{ textDecoration: 'underline' }}>bizimlə əlaqə saxlayın</Link>.</div>}
    </main>
  );
}

const PLACES: Record<string, string> = { mingecevir: 'Mingəçevir', qobustan: 'Qobustan', sabran: 'Əmbil gölü, Şabran', xizi: 'Xızı, Altıağac', qebele: 'Qəbələ', quba: 'Quba və Şahdağ', xinaliq: 'Xınalıq', seki: 'Şəki', lenkeran: 'Lənkəran və Hirkan', naxcivan: 'Naxçıvan', istanbul: 'İstanbul', antalya: 'Antalya', dubay: 'Dubay', tbilisi: 'Tbilisi və Batumi', sharm: 'Şarm əl-Şeyx' };

/** Photos from Wikimedia Commons require the author and the licence to be named; this page does that for every photo on the site. */
export function PhotoCreditsPage() {
  useTitle('Foto mənbələri');
  const credits = useQuery({ queryKey: ['photo-credits'], queryFn: async () => (await fetch('/photo-credits.json')).json() as Promise<Record<string, { file: string; title: string; author: string; license: string; source: string }[]>> });
  return (
    <main className="shell page-content narrow-page">
      <Crumb items={[['Foto mənbələri']]} />
      <div className="extra-heading"><h1>Foto mənbələri</h1><p>Saytdakı turizm fotoları Wikimedia Commons-dan açıq lisenziyalarla götürülüb. Müəlliflərə təşəkkür edirik.</p></div>
      {credits.data && Object.entries(credits.data).map(([key, items]) => (
        <section className="account-section" key={key}>
          <h2>{PLACES[key] ?? key}</h2>
          <ul className="credit-list">
            {items.map((c) => (
              <li key={c.file}>
                <a href={c.source} target="_blank" rel="noopener noreferrer">{c.title.replace(/\.[a-z]+$/i, '')}</a>
                <Facts items={[[UserRound, c.author], [Scale, c.license]]} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

const PASSWORD_HINT = 'Parol ən azı 8 simvol olmalı, hərf və rəqəm ehtiva etməlidir';

/** A company only asks to join; everything else is filled in after an admin lets it in. */
export function PartnersPage() {
  useTitle('Şirkət qeydiyyatı');
  const [f, setF] = useState({ company: '', voen: '', fullName: '', phone: '', email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const apply = useMutation({
    mutationFn: () => api.post(`${P}/partners/apply`, {
      legalName: f.company.trim(), brandName: f.company.trim(), voen: f.voen.trim(), fullName: f.fullName.trim(),
      phone: f.phone.trim(), email: f.email.trim(), password: f.password, categoryIds: [],
    }),
    onError: (e) => {
      const fe = fieldErrors(e);
      setErrors({ ...fe, ...(fe.legalName || fe.brandName ? { company: fe.legalName ?? fe.brandName } : {}) });
    },
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!f.company.trim()) local.company = 'Şirkətin adı tələb olunur';
    if (!/^\d{10}$/.test(f.voen.trim())) local.voen = 'VÖEN 10 rəqəmdən ibarət olmalıdır';
    if (!f.fullName.trim()) local.fullName = 'Ad və soyad tələb olunur';
    if (!f.phone.trim() || phoneIssue(f.phone)) local.phone = 'Telefon nömrəsi düzgün deyil';
    if (!f.email.trim() || emailIssue(f.email)) local.email = EMAIL_HINT;
    if (f.password.length < 8 || !/\d/.test(f.password) || !/\p{L}/u.test(f.password)) local.password = PASSWORD_HINT;
    setErrors(local);
    if (Object.keys(local).length === 0) apply.mutate();
  }
  const field = (k: keyof typeof f, label: string, icon: LucideIcon, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <JoinField label={label} icon={icon} value={f[k]} onChange={set(k)} error={errors[k]} {...props} />
  );
  return (
    <JoinShell
      tone="navy"
      image="onboarding-business"
      title="Şirkətinizi AzTrip-ə qoşun"
      text="Rezervasiyaları, müştəriləri, təklifləri və maliyyəni bir paneldən idarə edin."
      numbered
      points={[[Send, 'Müraciət göndərin'], [SearchCheck, 'Komandamız müraciəti yoxlayır'], [LogIn, 'Panelə daxil olub işə başlayın']]}
    >
      {apply.isSuccess ? (
        <div className="join-done" role="status">
          
          <h1>Müraciətiniz göndərildi</h1>
          <p>{f.email.trim()} ünvanına məktub göndərdik, içindəki keçidlə e-poçtunuzu təsdiqləyin. Komandamız müraciəti yoxlayacaq, sonra seçdiyiniz parolla şirkət panelinə daxil ola bilərsiniz. Bu e-poçtla əvvəldən hesab varsa, məktubda bunu yazdıq.</p>
          <button type="button" className="join-submit" onClick={() => openAuth({ switching: true })}>Şirkət girişi</button>
        </div>
      ) : (
        <>
          <h1>Şirkət qeydiyyatı</h1>
          <p className="join-lead">Qısa müraciət göndərin, qalanını təsdiqdən sonra tamamlayarsınız.</p>
          <form onSubmit={submit} noValidate>
            <div className="join-grid">
              {field('company', 'Şirkətin adı', Building2, { autoComplete: 'organization', placeholder: 'Şirkətinizin adı' })}
              {field('voen', 'VÖEN', Hash, { inputMode: 'numeric', maxLength: 10, placeholder: '10 rəqəm' })}
              {field('fullName', 'Ad və soyadınız', UserRound, { autoComplete: 'name', placeholder: 'Əlaqə şəxsi' })}
              {field('phone', 'Telefon', Phone, { type: 'tel', placeholder: '+994 50 123 45 67', autoComplete: 'tel' })}
              {field('email', 'E-poçt', Mail, { type: 'email', autoComplete: 'email', placeholder: 'ad@sirket.az' })}
              {field('password', 'Parol', Lock, { type: 'password', autoComplete: 'new-password', placeholder: '8+ hərf və rəqəm' })}
            </div>
            {apply.isError && !Object.keys(errors).length && <p className="flow-error" role="alert">{errorMessage(apply.error)}</p>}
            <button className="join-submit" disabled={apply.isPending}>{apply.isPending ? 'Göndərilir...' : 'Müraciət göndər'}</button>
          </form>
          <div className="join-links">
            <button type="button" className="join-company" onClick={() => openAuth({ switching: true })}>Artıq hesabınız var? Daxil olun</button>
          </div>
        </>
      )}
    </JoinShell>
  );
}

export function NotFoundPage() {
  useTitle('Səhifə tapılmadı');
  return <main className="shell page-content"><Empty image="error-404" title="Səhifə tapılmadı" copy="Axtardığınız səhifə mövcud deyil və ya köçürülüb." to="/" action="Ana səhifə" /></main>;
}
