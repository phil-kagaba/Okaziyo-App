'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ImagePlus, Loader2, Send, X } from 'lucide-react';
import { CATEGORIES, CONDITIONS } from '@/lib/shared';

const MAX = 5;

export default function SellForm({ defaultLocation }: { defaultLocation: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const imgs = Array.from(list).filter((f) => f.type.startsWith('image/'));
    setFiles((prev) => [...prev, ...imgs].slice(0, MAX));
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    addFiles(e.dataTransfer.files);
  }

  function fail(msg: string) {
    setError(msg);
    setBusy(false);
    requestAnimationFrame(() => errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const fd = new FormData(e.currentTarget);
    if (!files.length) return fail('Add at least one photo of your product.');
    if (!String(fd.get('name')).trim()) return fail('Please enter the product name.');
    if (!(Number(String(fd.get('price')).replace(/[^\d.]/g, '')) > 0)) return fail('Please enter a valid price.');

    files.forEach((f) => fd.append('images', f));
    setBusy(true);
    const res = await fetch('/api/products', { method: 'POST', body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return fail(data.error || 'Could not post your product. Please try again.');
    router.push(`/product/${data.id}`);
    router.refresh();
  }

  return (
    <form className="panel form" onSubmit={onSubmit} noValidate>
      {error && <div ref={errorRef} className="alert error show" role="alert">{error}</div>}

      <div className="field">
        <label>
          Photos <span className="muted" style={{ fontWeight: 400 }}>(up to {MAX} — the first one is the cover)</span>
        </label>
        {files.length < MAX && (
          <label
            className={`dropzone ${drag ? 'drag' : ''}`}
            onDragEnter={(e) => { e.preventDefault(); setDrag(true); }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
          >
            <div className="ic"><ImagePlus size={26} /></div>
            <strong>Tap to add photos</strong>
            <span className="muted">or drag & drop them here · JPG, PNG, WEBP</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              hidden
              onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
            />
          </label>
        )}
        {files.length > 0 && (
          <div className="previews">
            {previews.map((src, i) => (
              <div className="preview" key={src}>
                <img src={src} alt="" />
                <button type="button" aria-label="Remove photo" onClick={() => setFiles((f) => f.filter((_, j) => j !== i))}>
                  <X size={14} strokeWidth={3} />
                </button>
                {i === 0 && <span className="cover">Cover</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="field">
        <label htmlFor="name">Product name</label>
        <input className="input" id="name" name="name" maxLength={120} placeholder="e.g. iPhone 12, 128GB, blue" />
      </div>

      <div className="row-2">
        <div className="field">
          <label htmlFor="price">Price (RWF)</label>
          <input className="input" id="price" name="price" inputMode="numeric" placeholder="e.g. 250000" />
        </div>
        <div className="field">
          <label htmlFor="location">Location</label>
          <input className="input" id="location" name="location" maxLength={120} defaultValue={defaultLocation} placeholder="e.g. Kigali, Remera" />
        </div>
      </div>

      <div className="row-2">
        <div className="field">
          <label htmlFor="category">Category</label>
          <select className="select" id="category" name="category" defaultValue="Other">
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="condition">Condition</label>
          <select className="select" id="condition" name="condition" defaultValue="Used - Good">
            {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="description">
          Description <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>
        </label>
        <textarea
          className="textarea"
          id="description"
          name="description"
          maxLength={3000}
          placeholder="How old is it? Any scratches or issues? Why are you selling?"
        />
      </div>

      <button className="btn btn-primary btn-block" type="submit" disabled={busy} style={{ height: 52 }}>
        {busy ? <><Loader2 size={20} className="spin" /> Posting…</> : <><Send size={18} /> Post my product</>}
      </button>
    </form>
  );
}
