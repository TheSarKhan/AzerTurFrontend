import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Dialog, Field, IconButton, Input, useToast } from '@aztrip/ui';
import type { TourEditor } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, B } from '../../../lib/api';

type Draft = { id?: string; name: string; capacity: number; description: string };

/** Room types are optional; they only matter when a room needs its own price. */
export function RoomsDialog({ tour, open, onClose, onSaved }: { tour: TourEditor; open: boolean; onClose: () => void; onSaved: (t: TourEditor) => void }) {
  const toast = useToast();
  const [rooms, setRooms] = useState<Draft[]>(() => tour.rooms.map((r) => ({ id: r.id, name: r.name, capacity: r.capacity, description: r.description ?? '' })));
  const [error, setError] = useState<string | null>(null);
  const valid = rooms.every((r) => r.name.trim() && r.capacity >= 1);
  const save = useMutation({
    mutationFn: () => api.put<TourEditor>(`${B}/tours/${tour.id}/rooms`, rooms.map((r) => ({ id: r.id, name: r.name.trim(), capacity: r.capacity, description: r.description.trim() || null }))),
    onSuccess: (t) => { onSaved(t); toast.show({ tone: 'success', title: 'Otaq növləri saxlanıldı' }); onClose(); },
    onError: (e) => setError(errorMessage(e)),
  });
  const patch = (i: number, p: Partial<Draft>) => setRooms((l) => l.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <Dialog open={open} onClose={onClose} size="lg" title="Otaq növləri" description="Otaq növünə görə fərqli qiymət tətbiq etmək istəyirsinizsə əlavə edin. Əks halda boş saxlaya bilərsiniz."
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button onClick={() => save.mutate()} loading={save.isPending} disabled={!valid}>Saxla</Button></>}>
      <div className="flex flex-col gap-4">
        {error && <Alert tone="danger">{error}</Alert>}
        {rooms.length === 0 && <p className="type-p-body text-fg-2">Otaq növü əlavə edilməyib.</p>}
        {rooms.map((r, i) => (
          <div key={i} className="grid items-end gap-3 sm:grid-cols-[2fr_100px_2fr_auto]">
            <Field label="Ad" required error={!r.name.trim() ? 'Tələb olunur' : undefined}><Input value={r.name} onChange={(e) => patch(i, { name: e.target.value })} /></Field>
            <Field label="Tutum"><Input type="number" min={1} max={20} value={r.capacity} onChange={(e) => patch(i, { capacity: Number(e.target.value) })} /></Field>
            <Field label="Qeyd"><Input value={r.description} onChange={(e) => patch(i, { description: e.target.value })} /></Field>
            <IconButton label="Otağı sil" onClick={() => setRooms((l) => l.filter((_, j) => j !== i))}><Trash2 size={18} /></IconButton>
          </div>
        ))}
        <div><Button variant="secondary" size="sm" iconStart={<Plus size={16} />} onClick={() => setRooms((l) => [...l, { name: '', capacity: 2, description: '' }])}>Otaq əlavə et</Button></div>
      </div>
    </Dialog>
  );
}
