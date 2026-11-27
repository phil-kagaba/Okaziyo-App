'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';

export default function SearchBar() {
  const params = useSearchParams();
  const pathname = usePathname();
  const q = pathname === '/' ? params.get('q') ?? '' : '';

  return (
    <form className="header-search" action="/" method="get" role="search">
      <Search size={18} strokeWidth={2.2} />
      <input
        key={q}
        type="search"
        name="q"
        defaultValue={q}
        placeholder="Search phones, shoes, sofas…"
        aria-label="Search products"
      />
    </form>
  );
}
