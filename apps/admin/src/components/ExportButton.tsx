import { useMutation } from '@tanstack/react-query';
import { Button, useToast } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { Download } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { api, A } from '../lib/api';
import { saveBlob } from '../lib/download';

/** Downloads the list as CSV with the filters currently applied; shown only to admins who may export. */
export function ExportButton({ name, filters }: { name: string; filters?: Record<string, string | number | null | undefined> }) {
  const { can } = useAuth();
  const toast = useToast();
  const m = useMutation({
    mutationFn: () => api.download(`${A}/export/${name}`, filters),
    onSuccess: ({ blob, filename }) => saveBlob(blob, filename || `${name}.csv`),
    onError: (e) => toast.show({ tone: 'danger', title: 'Yükləmək alınmadı', description: errorMessage(e) }),
  });
  if (!can('platform.export')) return null;
  return <Button variant="secondary" iconStart={<Download size={18} />} loading={m.isPending} onClick={() => m.mutate()}>CSV yüklə</Button>;
}
