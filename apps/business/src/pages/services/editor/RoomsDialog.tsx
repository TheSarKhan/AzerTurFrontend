import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Dialog, Field, IconButton, Input, Select, useToast } from '@aztrip/ui';
import type { TourEditor } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, B } from '../../../lib/api';
import { HotelField } from './HotelField';

type Draft = { id?: string; name: string; capacity: number; description: string; stars: number | null; hotelId: string | null };

/** Room types are optional; they only matter when a room needs its own price. */
export function RoomsDialog({ tour, open, onClose, onSaved }: { tour: TourEditor; open: boolean; onClose: () => void; onSaved: (t: TourEditor) => void }) {
  const toast = useToast();
  const [rooms, setRooms] = useState<Draft[]>(() => tour.rooms.map((r) => ({ id: r.id, name: r.name, capacity: r.capacity, description: r.description ?? '', stars: r.stars, hotelId: r.hotelId })));
  const [error, setError] = useState<string | null>(null);
  const valid = rooms.every((r) => r.name.trim() && r.capacity >= 1);
  const save = useMutation({
    mutationFn: () => api.put<TourEditor>(`${B}/tours/${tour.id}/rooms`, rooms.map((r) => ({ id: r.id, name: r.name.trim(), capacity: r.capacity, description: r.description.trim() || null, stars: r.stars, hotelId: r.hotelId }))),
    onSuccess: (t) => { onSaved(t); toast.show({ tone: 'success', title: 'Otaq növləri saxlanıldı' }); onClose(); },
    onError: (e) => setError(errorMessage(e)),
  });
  const patch = (i: number, p: Partial<Draft>) => setRooms((l) => l.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <Dialog open={open} onClose={onClose} size="lg" title="Otaq növləri" description="Otağa görə fərqli qiymət varsa əlavə edin. Bir neçə otel təklif edirsinizsə, hər birini ayrıca yazıb ulduzunu seçin."
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button onClick={() => save.mutate()} loading={save.isPending} disabled={!valid}>Saxla</Button></>}>
      <div className="flex flex-col gap-4">
        {error && <Alert tone="danger">{error}</Alert>}
        {rooms.length === 0 && <p className="type-p-body text-fg-2">Otaq növü əlavə edilməyib.</p>}
        {rooms.map((r, i) => (
          <div key={r.id ?? `new-${i}`} className="flex flex-col gap-2 border-b border-line pb-4">
          <div className="grid items-end gap-3 sm:grid-cols-[2fr_110px_90px_2fr_auto]">
            <Field label="Ad" required error={!r.name.trim() ? 'Tələb olunur' : undefined}><Input value={r.name} onChange={(e) => patch(i, { name: e.target.value })} /></Field>
            <Field label="Ulduz"><Select value={r.stars ?? ''} onChange={(e) => patch(i, { stars: e.target.value ? Number(e.target.value) : null })}><option value="">Yox</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
            <Field label="Tutum"><Input type="number" min={1} max={20} value={r.capacity} onChange={(e) => patch(i, { capacity: Number(e.target.value) })} /></Field>
            <Field label="Qeyd"><Input value={r.description} onChange={(e) => patch(i, { description: e.target.value })} /></Field>
            <IconButton label="Otağı sil" onClick={() => setRooms((l) => l.filter((_, j) => j !== i))}><Trash2 size={18} /></IconButton>
          </div>
            <HotelField hotelId={r.hotelId} countryId={tour.base.countryId} cityId={tour.base.cityId} onPick={(h) => patch(i, { hotelId: h.id, name: h.name, stars: h.stars })} onClear={() => patch(i, { hotelId: null })} />
          </div>
        ))}
        <div><Button variant="secondary" size="sm" iconStart={<Plus size={16} />} onClick={() => setRooms((l) => [...l, { name: '', capacity: 2, description: '', stars: null, hotelId: null }])}>Otaq əlavə et</Button></div>
      </div>
    </Dialog>
  );
}
