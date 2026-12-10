import { FlipHorizontal2, RotateCcw, RotateCw } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import '../styles/photo-editor.css';

const OUTPUT = 640;
const MAX_ZOOM = 4;

/** Position is measured in parts of the frame, so the preview and the saved picture always match. */
interface View { zoom: number; x: number; y: number; turns: number; mirrored: boolean }
const START: View = { zoom: 1, x: 0, y: 0, turns: 0, mirrored: false };

/** Keeps the frame covered: the picture can never be dragged far enough to show an empty edge. */
function inside(image: ImageBitmap, v: View): View {
  const sideways = Math.abs(v.turns) % 2 === 1;
  const width = sideways ? image.height : image.width;
  const height = sideways ? image.width : image.height;
  const zoom = Math.min(MAX_ZOOM, Math.max(1, v.zoom));
  const room = (length: number) => Math.max(0, ((length * zoom) / Math.min(width, height) - 1) / 2);
  const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));
  return { ...v, zoom, x: clamp(v.x, room(width)), y: clamp(v.y, room(height)) };
}

function draw(canvas: HTMLCanvasElement, image: ImageBitmap, v: View) {
  const g = canvas.getContext('2d');
  if (!g) return;
  const side = canvas.width;
  const k = (v.zoom * side) / Math.min(image.width, image.height);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#fff'; // transparent pictures get a white background
  g.fillRect(0, 0, side, side);
  g.translate(side * (0.5 + v.x), side * (0.5 + v.y));
  if (v.mirrored) g.scale(-1, 1);
  g.rotate((v.turns * Math.PI) / 2);
  g.drawImage(image, (-image.width * k) / 2, (-image.height * k) / 2, image.width * k, image.height * k);
}

/**
 * Lets the customer frame the photo before it is uploaded. Only the framed square is sent, re-drawn, so the hidden
 * data a phone photo carries (such as where it was taken) stays on the device.
 */
export function PhotoEditor({ file, onCancel, onDone }: { file: File; onCancel: () => void; onDone: (photo: Blob) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [image, setImage] = useState<ImageBitmap | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState(START);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
  }, []);
  useEffect(() => {
    let gone = false;
    let loaded: ImageBitmap | null = null;
    createImageBitmap(file).then(
      (bitmap) => {
        if (gone) return bitmap.close();
        loaded = bitmap;
        setImage(bitmap);
      },
      () => !gone && setFailed(true),
    );
    return () => {
      gone = true;
      loaded?.close();
    };
  }, [file]);
  useEffect(() => {
    if (image && canvas.current) draw(canvas.current, image, view);
  }, [image, view]);

  const change = (next: (v: View) => Partial<View>) => {
    if (image) setView((v) => inside(image, { ...v, ...next(v) }));
  };
  const move = (dx: number, dy: number) => change((v) => ({ x: v.x + dx, y: v.y + dy }));
  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return;
    const size = e.currentTarget.getBoundingClientRect().width;
    move((e.clientX - last.current.x) / size, (e.clientY - last.current.y) / size);
    last.current = { x: e.clientX, y: e.clientY };
  };
  const arrows = (e: KeyboardEvent) => {
    const step: Record<string, [number, number]> = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] };
    const by = step[e.key];
    if (!by) return;
    e.preventDefault();
    move(...by);
  };
  // turning also turns the offset, so the same part of the picture stays in the middle
  const turn = (direction: 1 | -1) => change((v) => ({ turns: v.turns + (v.mirrored ? -direction : direction), x: -direction * v.y, y: direction * v.x }));

  function save() {
    if (!image) return;
    const out = document.createElement('canvas');
    out.width = out.height = Math.max(256, Math.min(OUTPUT, Math.round(Math.min(image.width, image.height) / view.zoom)));
    draw(out, image, view);
    out.toBlob((blob) => blob && onDone(blob), 'image/jpeg', 0.9);
  }

  return createPortal(
    <dialog ref={dialog} className="photo-editor" aria-labelledby="photo-editor-title" onClose={onCancel}>
      <h2 id="photo-editor-title">Şəkli hazırla</h2>
      {failed ? (
        <p className="pe-error" role="alert">Bu şəkil açılmadı. JPG, PNG və ya WebP seç.</p>
      ) : (
        <>
          <div className="pe-stage">
            <canvas
              ref={canvas}
              width={OUTPUT}
              height={OUTPUT}
              tabIndex={0}
              aria-label="Şəklin yerini dəyişmək üçün sürüşdür və ya ox düymələrindən istifadə et"
              onKeyDown={arrows}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                last.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerMove={drag}
              onPointerUp={() => (last.current = null)}
              onPointerCancel={() => (last.current = null)}
              onWheel={(e) => change((v) => ({ zoom: v.zoom - e.deltaY * 0.002 }))}
            />
          </div>
          <p className="pe-hint">Şəkli sürüşdürüb yerinə qoy</p>
          <label className="pe-zoom">
            Yaxınlaşdır
            <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={view.zoom} onChange={(e) => change(() => ({ zoom: Number(e.target.value) }))} disabled={!image} />
          </label>
          <div className="pe-tools">
            <button type="button" onClick={() => turn(-1)} disabled={!image}><RotateCcw size={17} />Sola</button>
            <button type="button" onClick={() => turn(1)} disabled={!image}><RotateCw size={17} />Sağa</button>
            <button type="button" onClick={() => change((v) => ({ mirrored: !v.mirrored, x: -v.x }))} disabled={!image}><FlipHorizontal2 size={17} />Güzgü</button>
            <button type="button" onClick={() => setView(START)} disabled={!image}>Sıfırla</button>
          </div>
        </>
      )}
      <div className="pe-actions">
        <button type="button" className="pe-cancel" onClick={onCancel}>Ləğv et</button>
        {!failed && <button type="button" className="pe-save" onClick={save} disabled={!image}>Yadda saxla</button>}
      </div>
    </dialog>,
    document.body,
  );
}
