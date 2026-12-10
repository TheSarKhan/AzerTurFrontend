import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Dialog, Field, FileDropzone, IconButton, Input, Select, useToast } from '@aztrip/ui';
import type { Hotel, HotelPlace, UploadedFile } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { BedDouble, MapPin, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { api, B } from '../../../lib/api';
import { fileUrl, useCities, useCountries } from '../../../lib/reference';
import { MapPicker } from './MapPicker';

type Draft = { id?: string; name: string; countryId: string; cityId: string; stars: number | null; address: string; latitude: number | null; longitude: number | null; photoFileIds: string[] };

const BAKU = { latitude: 40.4093, longitude: 49.8671 };
const stop = (e: SyntheticEvent) => e.stopPropagation();
const contain = { onClick: stop, onCancel: stop };

/** Pick a hotel from the shared directory, or add one with its photos and its place on the map. */
export function HotelDialog({ onClose, onPick, countryId, cityId }: { onClose: () => void; onPick: (h: Hotel) => void; countryId?: string | null; cityId?: string | null }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [q, setQ] = useState('');
  const found = useQuery({ queryKey: ['hotels', q], queryFn: () => api.get<Hotel[]>(`${B}/hotels`, { q: q.trim() || undefined }), placeholderData: (prev) => prev });

  const blank = (): Draft => ({ name: q.trim(), countryId: countryId ?? '', cityId: cityId ?? '', stars: null, address: '', latitude: null, longitude: null, photoFileIds: [] });

  // events from this dialog must not reach the dialog or drawer it was opened from
  return (
    <div {...contain}>
      {draft ? (
        <HotelForm draft={draft} setDraft={setDraft} onBack={() => setDraft(null)} onClose={onClose} onSaved={onPick} />
      ) : (
        <Dialog open onClose={onClose} title="Otel seçin" footer={<Button iconStart={<Plus size={16} />} onClick={() => setDraft(blank())}>Yeni otel əlavə et</Button>}>
          <div className="flex flex-col gap-3">
            <Field label="Axtarış"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Otelin adı" autoFocus /></Field>
            {found.isError && <Alert tone="danger">{errorMessage(found.error)}</Alert>}
            {found.data?.length === 0 && <p className="type-p-body text-fg-2">Bu adda otel bazada yoxdur. Yeni otel kimi əlavə edin.</p>}
            {found.data?.map((h) => (
              <div key={h.id} className="flex items-center gap-2 rounded-card border border-line p-2 hover:bg-page-alt">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onPick(h)}>
                  <HotelThumb hotel={h} />
                  <span className="min-w-0">
                    <span className="type-label block truncate text-fg">{h.name}</span>
                    <span className="type-caption block text-muted">{h.city}{h.stars ? `, ${h.stars} ulduz` : ''}</span>
                  </span>
                </button>
                {h.editable && (
                  <IconButton label={`${h.name}: düzəlt`} onClick={() => setDraft({ id: h.id, name: h.name, countryId: '', cityId: h.cityId, stars: h.stars, address: h.address ?? '', latitude: h.latitude, longitude: h.longitude, photoFileIds: h.photoFileIds })}>
                    <Pencil size={16} />
                  </IconButton>
                )}
              </div>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  );
}

export function HotelThumb({ hotel }: { hotel: Hotel }) {
  const src = fileUrl(hotel.photoFileIds[0]);
  return src ? <img src={src} alt="" className="h-12 w-16 flex-none rounded-md object-cover" /> : <span className="grid h-12 w-16 flex-none place-items-center rounded-md bg-page-alt text-muted"><BedDouble size={18} /></span>;
}

function HotelForm({ draft, setDraft, onBack, onClose, onSaved }: { draft: Draft; setDraft: (d: Draft) => void; onBack: () => void; onClose: () => void; onSaved: (h: Hotel) => void }) {
  const toast = useToast();
  const client = useQueryClient();
  const countries = useCountries();
  const allCities = useCities(null);
  const country = draft.countryId || allCities.data?.find((c) => c.id === draft.cityId)?.countryId || '';
  const cities = allCities.data?.filter((c) => c.countryId === country) ?? [];
  const city = allCities.data?.find((c) => c.id === draft.cityId);
  const center = city?.latitude != null && city.longitude != null ? { latitude: city.latitude, longitude: city.longitude } : BAKU;
  const [uploading, setUploading] = useState(false);
  const patch = (p: Partial<Draft>) => setDraft({ ...draft, ...p });

  const places = useMutation({ mutationFn: () => api.get<HotelPlace[]>(`${B}/hotels/places`, { q: draft.name.trim(), cityId: draft.cityId }) });
  const save = useMutation({
    mutationFn: () => {
      const body = { name: draft.name.trim(), cityId: draft.cityId, stars: draft.stars, address: draft.address.trim() || null, latitude: draft.latitude, longitude: draft.longitude, photoFileIds: draft.photoFileIds };
      return draft.id ? api.put<Hotel>(`${B}/hotels/${draft.id}`, body) : api.post<Hotel>(`${B}/hotels`, body);
    },
    onSuccess: (h) => {
      void client.invalidateQueries({ queryKey: ['hotels'] });
      client.setQueryData(['hotel', h.id], h);
      toast.show({ tone: 'success', title: 'Otel saxlanıldı' });
      onSaved(h);
    },
  });

  async function upload(files: File[]) {
    setUploading(true);
    const added: string[] = [];
    for (const f of files.slice(0, 10 - draft.photoFileIds.length)) {
      try {
        const form = new FormData();
        form.append('file', f);
        form.append('purpose', 'TOUR_MEDIA');
        added.push((await api.upload<UploadedFile>(`${B}/files`, form)).id);
      } catch (e) {
        toast.show({ tone: 'danger', title: `"${f.name}" yüklənmədi`, description: errorMessage(e) });
      }
    }
    setUploading(false);
    if (added.length) patch({ photoFileIds: [...draft.photoFileIds, ...added] });
  }

  return (
    <Dialog open onClose={onClose} size="lg" title={draft.id ? 'Oteli düzəlt' : 'Yeni otel'}
      footer={<><Button variant="secondary" onClick={onBack}>Geri</Button><Button onClick={() => save.mutate()} loading={save.isPending} disabled={!draft.name.trim() || !draft.cityId || uploading}>Saxla</Button></>}>
      <div className="flex flex-col gap-4">
        {save.isError && <Alert tone="danger">{errorMessage(save.error)}</Alert>}
        <div className="grid gap-4 sm:grid-cols-6">
          <Field className="sm:col-span-4" label="Otelin adı" required><Input value={draft.name} maxLength={160} onChange={(e) => patch({ name: e.target.value })} /></Field>
          <Field className="sm:col-span-2" label="Ulduz"><Select value={draft.stars ?? ''} onChange={(e) => patch({ stars: e.target.value ? Number(e.target.value) : null })}><option value="">Yoxdur</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
          <Field className="sm:col-span-3" label="Ölkə" required><Select value={country} onChange={(e) => patch({ countryId: e.target.value, cityId: '' })}><option value="">Seçin</option>{countries.data?.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
          <Field className="sm:col-span-3" label="Şəhər" required><Select value={draft.cityId} disabled={!country} onChange={(e) => patch({ countryId: country, cityId: e.target.value })}><option value="">{country ? 'Seçin' : 'Əvvəlcə ölkə'}</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="type-label text-fg">Xəritədə yeri</span>
            <div className="flex gap-2">
              {draft.latitude != null && <Button variant="secondary" size="sm" onClick={() => patch({ latitude: null, longitude: null })}>Nöqtəni sil</Button>}
              <Button variant="secondary" size="sm" iconStart={<Search size={16} />} onClick={() => places.mutate()} loading={places.isPending} disabled={!draft.name.trim() || !draft.cityId}>Adına görə tap</Button>
            </div>
          </div>
          {places.isError && <Alert tone="danger">{errorMessage(places.error)}</Alert>}
          {places.data?.length === 0 && <p className="type-p-body text-fg-2">Tapılmadı. Xəritədə otelin yerinə klikləyin.</p>}
          {places.data?.map((p) => (
            <button type="button" key={`${p.latitude},${p.longitude}`} className="flex items-start gap-2 rounded-card border border-line p-2 text-left hover:bg-page-alt"
              onClick={() => { patch({ latitude: p.latitude, longitude: p.longitude, address: p.address }); places.reset(); }}>
              <MapPin size={16} className="mt-0.5 flex-none text-primary" />
              <span className="type-caption text-fg">{p.address}</span>
            </button>
          ))}
          <MapPicker value={draft.latitude != null && draft.longitude != null ? { latitude: draft.latitude, longitude: draft.longitude } : null} center={center} onChange={(p) => patch(p)} />
          <p className="type-caption text-muted">Dəqiqləşdirmək üçün xəritədə otelin üstünə klikləyin.</p>
        </div>

        <Field label="Ünvan"><Input value={draft.address} maxLength={300} onChange={(e) => patch({ address: e.target.value })} /></Field>

        <div className="flex flex-col gap-2">
          <span className="type-label text-fg">Şəkillər</span>
          {draft.photoFileIds.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {draft.photoFileIds.map((id) => (
                <div key={id} className="relative">
                  <img src={fileUrl(id) ?? ''} alt="" className="aspect-[4/3] w-full rounded-md object-cover" />
                  <IconButton label="Şəkli sil" className="absolute right-1 top-1 bg-white" onClick={() => patch({ photoFileIds: draft.photoFileIds.filter((x) => x !== id) })}><Trash2 size={15} /></IconButton>
                </div>
              ))}
            </div>
          )}
          {draft.photoFileIds.length < 10 && <FileDropzone multiple onFiles={(f) => void upload(f)} disabled={uploading} label={uploading ? 'Yüklənir…' : 'Şəkil əlavə et'} hint="Ən çox 10 şəkil" />}
        </div>
      </div>
    </Dialog>
  );
}
