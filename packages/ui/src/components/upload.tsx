import { UploadCloud } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { cn } from '../lib/cn';

/** Drag and drop plus a real file input (keyboard accessible). Validates type and size before handing files over. */
export function FileDropzone({ onFiles, accept = 'image/jpeg,image/png,image/webp', multiple, maxSizeMb = 10, label = 'Faylı bura sürüşdürün və ya seçin', hint, disabled }: {
  onFiles: (files: File[]) => void; accept?: string; multiple?: boolean; maxSizeMb?: number; label?: string; hint?: string; disabled?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accepted = accept.split(',').map((s) => s.trim());

  const handle = (list: FileList | null) => {
    if (!list || disabled) return;
    const files = Array.from(list);
    const bad = files.find((f) => !accepted.includes(f.type));
    if (bad) return setError(`"${bad.name}" dəstəklənmir`);
    const big = files.find((f) => f.size > maxSizeMb * 1024 * 1024);
    if (big) return setError(`"${big.name}" ${maxSizeMb} MB-dan böyükdür`);
    setError(null);
    onFiles(multiple ? files : files.slice(0, 1));
    if (input.current) input.current.value = '';
  };

  return (
    <div>
      <label
        htmlFor={id}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), handle(e.dataTransfer.files))}
        className={cn('flex cursor-pointer flex-col items-center gap-2 rounded-card border border-dashed px-6 py-8 text-center transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-info', over ? 'border-primary bg-selected' : 'border-line-input bg-white hover:bg-page-alt', disabled && 'cursor-not-allowed opacity-50')}
      >
        <UploadCloud size={28} className="text-muted" aria-hidden="true" />
        <span className="type-label text-fg">{label}</span>
        {hint && <span className="type-caption text-muted">{hint}</span>}
        <input ref={input} id={id} type="file" accept={accept} multiple={multiple} disabled={disabled} onChange={(e) => handle(e.target.files)} className="sr-only" />
      </label>
      {error && (
        <p role="alert" className="type-caption mt-1.5 text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
