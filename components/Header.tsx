import Link from 'next/link';
import { Suspense } from 'react';
import { Plus, Recycle } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import SearchBar from './SearchBar';
import UserMenu from './UserMenu';

export default async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="logo" aria-label="Okaziyo home">
          <span className="logo-mark"><Recycle size={20} strokeWidth={2.4} /></span>
          <span>Okazi<span className="accent">yo</span></span>
        </Link>

        <Suspense fallback={<div className="header-search" />}>
          <SearchBar />
        </Suspense>

        <div className="header-actions">
          <Link href="/sell" className="btn btn-primary">
            <Plus size={18} strokeWidth={2.6} />
            <span className="hide-mobile">Sell your item</span>
            <span className="show-mobile">Sell</span>
          </Link>
          {user ? (
            <UserMenu name={user.name} phone={user.phone} />
          ) : (
            <Link href="/login" className="btn btn-outline">Log in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
