'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LayoutList, LogOut, PlusCircle } from 'lucide-react';
import { initial } from '@/lib/shared';

export default function UserMenu({ name, phone }: { name: string; phone: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    setOpen(false);
    router.push('/');
    router.refresh();
  }

  return (
    <div className="user-menu" ref={ref}>
      <button
        type="button"
        className="avatar"
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {initial(name)}
      </button>
      <div className={`dropdown ${open ? 'open' : ''}`}>
        <div className="who">
          <strong>{name}</strong>
          <small>+{phone}</small>
        </div>
        <Link href="/sell#my-listings" onClick={() => setOpen(false)}><LayoutList size={18} /> My listings</Link>
        <Link href="/sell" onClick={() => setOpen(false)}><PlusCircle size={18} /> Post a product</Link>
        <button type="button" onClick={logout}><LogOut size={18} /> Log out</button>
      </div>
    </div>
  );
}
