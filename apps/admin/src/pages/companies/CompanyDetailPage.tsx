import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, CardHeader, ConfirmDialog, DescriptionList, EmptyState, Field, PageHeader, Skeleton, Textarea, formatDateTime, useToast, Facts } from '@aztrip/ui';
import type { BankAccount, CompanyDocument, CompanyHistoryItem } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Ban, Check, FileText, MailCheck, Play, RotateCcw, Undo2, X, Paperclip, Clock, UserRound, Coins, CreditCard, Globe } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { saveBlob } from '../../lib/download';
import { activityTypes, companyStatusLabels, companyStatusTones, documentKinds, documentStatus } from '../../lib/labels';
import type { AdminCompanyDetail } from '../../lib/types';

interface ActionDef {
  action: string;
  label: string;
  icon: ReactNode;
  needsReason: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  /** the extra permission, when it is not platform.companies.review */
  permission?: string;
  confirm: string;
}

const A_START: ActionDef = { action: 'START_REVIEW', label: 'Yoxlamağa başla', icon: <Play size={18} />, needsReason: false, variant: 'secondary', confirm: 'Şirkət "Yoxlanılır" statusuna keçəcək.' };
const A_APPROVE: ActionDef = { action: 'APPROVE', label: 'Təsdiq et', icon: <Check size={18} />, needsReason: false, confirm: 'Şirkət təsdiqlənəcək və tur yaymağa başlaya biləcək. Sahibinə bildiriş göndəriləcək.' };
const A_REVISION: ActionDef = { action: 'REQUEST_REVISION', label: 'Düzəliş istə', icon: <Undo2 size={18} />, needsReason: true, variant: 'secondary', confirm: 'Şirkət düzəliş edib yenidən göndərəcək. Səbəb sahibinə göstəriləcək.' };
const A_REJECT: ActionDef = { action: 'REJECT', label: 'Rədd et', icon: <X size={18} />, needsReason: true, variant: 'danger', confirm: 'Qeydiyyat rədd ediləcək. Səbəb sahibinə göstəriləcək.' };
const A_SUSPEND: ActionDef = { action: 'SUSPEND', label: 'Dayandır', icon: <Ban size={18} />, needsReason: true, variant: 'danger', permission: 'platform.companies.suspend', confirm: 'Şirkətin elanları marketplace-də görünməyəcək.' };
const A_REACTIVATE: ActionDef = { action: 'REACTIVATE', label: 'Yenidən aktiv et', icon: <RotateCcw size={18} />, needsReason: false, permission: 'platform.companies.suspend', confirm: 'Şirkət yenidən təsdiqli statusa qayıdacaq.' };
const A_DEACTIVATE: ActionDef = { action: 'DEACTIVATE', label: 'Deaktiv et', icon: <Ban size={18} />, needsReason: true, variant: 'danger', permission: 'platform.companies.suspend', confirm: 'Deaktiv edilmiş şirkət bir daha aktiv edilə bilməz.' };

/** Mirrors the transition table on the server; the server still decides. */
const ACTIONS: Record<string, ActionDef[]> = {
  PENDING_REVIEW: [A_START, A_APPROVE, A_REVISION, A_REJECT],
  UNDER_REVIEW: [A_APPROVE, A_REVISION, A_REJECT],
  REVISION_REQUIRED: [A_REJECT],
  REJECTED: [A_REVISION],
  APPROVED: [A_SUSPEND, A_DEACTIVATE],
  SUSPENDED: [A_REACTIVATE, A_DEACTIVATE],
};

const dash = (v: string | null | undefined) => (v && v.trim() ? v : <span className="text-muted">Daxil edilməyib</span>);

function ReasonDialog({ title, description, needsReason, confirmLabel, destructive, loading, onClose, onConfirm }: {
  title: string; description: string; needsReason: boolean; confirmLabel: string; destructive?: boolean; loading: boolean; onClose: () => void; onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const missing = needsReason && !reason.trim();
  return (
    <ConfirmDialog open onClose={onClose} onConfirm={() => !missing && onConfirm(reason.trim())} title={title} description={description} confirmLabel={confirmLabel} destructive={destructive} loading={loading}>
      <Field label={needsReason ? 'Səbəb' : 'Qeyd (istəyə görə)'} required={needsReason} helper={missing ? 'Səbəb yazmadan davam etmək olmaz' : undefined}>
        <Textarea rows={3} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </ConfirmDialog>
  );
}

export function CompanyDetailPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [pending, setPending] = useState<ActionDef | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [docReview, setDocReview] = useState<{ doc: CompanyDocument; status: 'ACCEPTED' | 'REJECTED' } | null>(null);

  const q = useQuery({ queryKey: ['companies', 'detail', id], queryFn: () => api.get<AdminCompanyDetail>(`${A}/companies/${id}`), enabled: Boolean(id) });
  const refresh = () => qc.invalidateQueries({ queryKey: ['companies'] });

  const review = useMutation({
    mutationFn: ({ action, reason }: { action: string; reason: string }) => api.post<AdminCompanyDetail['company']>(`${A}/companies/${id}/review`, { action, reason: reason || null }),
    onSuccess: (company) => {
      setPending(null);
      qc.setQueryData<AdminCompanyDetail>(['companies', 'detail', id], (old) => (old ? { ...old, company } : old));
      void refresh();
      toast.show({ tone: 'success', title: 'Status dəyişdi' });
    },
    onError: (e) => { setPending(null); toast.show({ tone: 'danger', title: 'Əməliyyat alınmadı', description: errorMessage(e) }); },
  });
  const reviewDoc = useMutation({
    mutationFn: ({ docId, status, note }: { docId: string; status: string; note: string }) => api.post(`${A}/companies/${id}/documents/${docId}/review`, { status, note: note || null }),
    onSuccess: () => { setDocReview(null); void refresh(); toast.show({ tone: 'success', title: 'Sənəd yoxlandı' }); },
    onError: (e) => { setDocReview(null); toast.show({ tone: 'danger', title: 'Əməliyyat alınmadı', description: errorMessage(e) }); },
  });
  const verifyEmail = useMutation({
    mutationFn: () => api.post(`${A}/companies/${id}/verify-email`),
    onSuccess: () => { setVerifying(false); void refresh(); toast.show({ tone: 'success', title: 'E-poçt təsdiqləndi' }); },
    onError: (e) => { setVerifying(false); toast.show({ tone: 'danger', title: 'Əməliyyat alınmadı', description: errorMessage(e) }); },
  });
  const openFile = useMutation({
    mutationFn: async (d: CompanyDocument) => {
      const { blob, filename } = await api.download(`${A}/files/${d.fileId}`);
      saveBlob(blob, filename || d.fileName);
    },
    onError: (e) => toast.show({ tone: 'danger', title: 'Fayl açılmadı', description: errorMessage(e) }),
  });

  const d = q.data;
  if (q.isError && !d) return <EmptyState kind="error" title="Şirkət yüklənmədi" description={errorMessage(q.error)} action={<Button onClick={() => void q.refetch()}>Yenidən cəhd et</Button>} />;
  if (!d) return <div className="grid gap-4"><Skeleton className="h-16 w-1/2" /><Skeleton className="h-64 w-full" /></div>;

  const c = d.company;
  const actions = (ACTIONS[c.status] ?? []).filter((a) => can(a.permission ?? 'platform.companies.review'));
  const rejectedDoc = d.documents.some((x) => x.status === 'REJECTED');

  return (
    <>
      <PageHeader
        title={c.brandName}
        description={c.legalName}
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Şirkətlər', to: '/companies' }, { label: c.brandName }]}
        actions={actions.map((a) => <Button key={a.action} variant={a.variant ?? 'primary'} iconStart={a.icon} onClick={() => setPending(a)}>{a.label}</Button>)}
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <StatusPill tone={companyStatusTones[c.status] ?? 'neutral'}>{companyStatusLabels[c.status] ?? c.status}</StatusPill>
        {!c.emailVerified && <StatusPill tone="warning">E-poçt təsdiqlənməyib</StatusPill>}
        {!c.emailVerified && can('platform.companies.review') && <Button size="sm" variant="secondary" iconStart={<MailCheck size={16} />} onClick={() => setVerifying(true)}>E-poçtu əl ilə təsdiqlə</Button>}
        {c.statusReason && <span className="type-p-body text-fg-2">Səbəb: {c.statusReason}</span>}
      </div>
      {c.status === 'PENDING_REVIEW' && rejectedDoc && <Alert tone="warning" className="mb-6" title="Rədd edilmiş sənəd var">Təsdiq etməzdən əvvəl düzəliş istəyin.</Alert>}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Şirkət məlumatları" />
          <DescriptionList items={[
            { label: 'Brend adı', value: c.brandName },
            { label: 'Rəsmi ad', value: dash(c.legalName) },
            { label: 'VÖEN', value: c.voen ? <span className="num">{c.voen}</span> : dash(null) },
            { label: 'Fəaliyyət növü', value: activityTypes[c.activityType] ?? c.activityType },
            { label: 'Ünvan', value: dash(c.address) },
            { label: 'Təsvir', value: dash(c.description) },
            { label: 'Vebsayt', value: dash(c.website) },
          ]} />
        </Card>
        <Card>
          <CardHeader title="Əlaqə" />
          <DescriptionList items={[
            { label: 'Nümayəndə', value: dash(c.representativeName) },
            { label: 'Vəzifə', value: dash(c.representativePosition) },
            { label: 'Nümayəndə telefonu', value: dash(c.representativePhone) },
            { label: 'Şirkət telefonu', value: dash(c.phone) },
            { label: 'E-poçt', value: dash(c.email) },
            { label: 'WhatsApp', value: dash(c.whatsapp) },
            { label: 'Instagram', value: dash(c.instagram) },
            { label: 'Göndərilib', value: c.submittedAt ? formatDateTime(c.submittedAt) : dash(null) },
          ]} />
        </Card>

        <Card>
          <CardHeader title="Sənədlər" description="Hər sənədi açıb yoxlayın. Hər açılış audit jurnalına yazılır." />
          {d.documents.length === 0 ? <EmptyState compact kind="empty" title="Sənəd yüklənməyib" /> : (
            <ul className="divide-y divide-line">
              {d.documents.map((x) => {
                const st = documentStatus[x.status] ?? { label: x.status, tone: 'neutral' as const };
                return (
                  <li key={x.id} className="flex flex-wrap items-center gap-3 py-3">
                    <FileText size={20} className="shrink-0 text-muted" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-fg">{documentKinds[x.kind] ?? x.kind}</p>
                      <p className="type-caption text-muted"><Facts items={[[Paperclip, x.fileName], [Clock, formatDateTime(x.createdAt)]]} /></p>
                      {x.reviewNote && <p className="type-caption text-fg-2">Qeyd: {x.reviewNote}</p>}
                    </div>
                    <StatusPill tone={st.tone} size="sm">{st.label}</StatusPill>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" loading={openFile.isPending && openFile.variables?.id === x.id} onClick={() => openFile.mutate(x)}>Aç</Button>
                      {can('platform.companies.review') && x.status !== 'ACCEPTED' && <Button size="sm" onClick={() => setDocReview({ doc: x, status: 'ACCEPTED' })}>Qəbul et</Button>}
                      {can('platform.companies.review') && x.status !== 'REJECTED' && <Button size="sm" variant="danger" onClick={() => setDocReview({ doc: x, status: 'REJECTED' })}>Rədd et</Button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Bank hesabları" />
          {d.bankAccounts.length === 0 ? <EmptyState compact kind="empty" title="Bank hesabı əlavə edilməyib" /> : (
            <ul className="divide-y divide-line">
              {d.bankAccounts.map((b: BankAccount) => (
                <li key={b.id} className="py-3">
                  <p className="font-semibold text-fg">{b.bankName}{b.primary && <span className="type-caption ml-2 text-primary">Əsas</span>}</p>
                  <p className="type-p-body text-fg-2"><Facts items={[[UserRound, b.accountHolder], [Coins, b.currency]]} /></p>
                  <p className="num type-p-body break-all text-fg"><Facts items={[[CreditCard, b.iban], [Globe, b.swift]]} /></p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Status tarixçəsi" />
        {d.history.length === 0 ? <EmptyState compact kind="empty" title="Tarixçə yoxdur" /> : (
          <ol className="divide-y divide-line">
            {d.history.map((h: CompanyHistoryItem, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3">
                <span className="type-p-body font-semibold text-fg">{h.fromStatus ? `${companyStatusLabels[h.fromStatus] ?? h.fromStatus} → ` : ''}{companyStatusLabels[h.toStatus] ?? h.toStatus}</span>
                <span className="type-caption text-muted"><Facts items={[[Clock, formatDateTime(h.createdAt)], [UserRound, h.actorName]]} /></span>
                {h.reason && <span className="type-p-body w-full text-fg-2">{h.reason}</span>}
              </li>
            ))}
          </ol>
        )}
      </Card>

      <ConfirmDialog
        open={verifying}
        onClose={() => setVerifying(false)}
        onConfirm={() => verifyEmail.mutate()}
        title="E-poçt əl ilə təsdiqlənsin?"
        description={`Sahibin e-poçtunun (${c.email ?? 'daxil edilməyib'}) doğruluğuna əmin olduğunuzu təsdiq edirsiniz. Bu əməliyyat audit jurnalına yazılır.`}
        confirmLabel="Təsdiqlə"
        loading={verifyEmail.isPending}
      />
      {pending && (
        <ReasonDialog
          title={`${pending.label}?`}
          description={pending.confirm}
          needsReason={pending.needsReason}
          confirmLabel={pending.label}
          destructive={pending.variant === 'danger'}
          loading={review.isPending}
          onClose={() => setPending(null)}
          onConfirm={(reason) => review.mutate({ action: pending.action, reason })}
        />
      )}
      {docReview && (
        <ReasonDialog
          title={docReview.status === 'ACCEPTED' ? 'Sənəd qəbul edilsin?' : 'Sənəd rədd edilsin?'}
          description={documentKinds[docReview.doc.kind] ?? docReview.doc.kind}
          needsReason={docReview.status === 'REJECTED'}
          confirmLabel={docReview.status === 'ACCEPTED' ? 'Qəbul et' : 'Rədd et'}
          destructive={docReview.status === 'REJECTED'}
          loading={reviewDoc.isPending}
          onClose={() => setDocReview(null)}
          onConfirm={(note) => reviewDoc.mutate({ docId: docReview.doc.id, status: docReview.status, note })}
        />
      )}
    </>
  );
}
