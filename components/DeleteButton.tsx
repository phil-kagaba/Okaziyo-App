'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Trash2 } from 'lucide-react';

export default function DeleteButton({
  id,
  small = false,
  redirectTo,
  label = 'Delete',
}: {
  id: number;
  small?: boolean;
  redirectTo?: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function onDelete() {
    if (!confirm('Delete this listing? This cannot be undone.')) return;
    setBusy(true);
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Could not delete. Please try again.');
      setBusy(false);
      return;
    }
    if (redirectTo) router.push(redirectTo);
    router.refresh();
  }

  return (
    <button
      type="button"
      className={`btn btn-danger ${small ? 'btn-sm' : 'btn-block'}`}
      onClick={onDelete}
      disabled={busy}
      aria-label={small ? 'Delete listing' : undefined}
    >
      {busy ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
      {label}
    </button>
  );
}
