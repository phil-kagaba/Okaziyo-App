import Link from 'next/link';
import { Camera, Handshake, MessageCircle, PackageOpen, Plus, Recycle, Search, SearchX } from 'lucide-react';
import { getProducts } from '@/lib/db';
import { CATEGORIES } from '@/lib/shared';
import { CATEGORY_ICONS } from '@/components/icons';
import ProductCard from '@/components/ProductCard';

const STEPS = [
  { icon: Camera, title: 'Snap & post', text: 'Add photos, name and price.' },
  { icon: Search, title: 'Buyers find you', text: 'Your item shows on the home page.' },
  { icon: MessageCircle, title: 'Chat on WhatsApp', text: 'Buyers tap Buy to message you.' },
  { icon: Handshake, title: 'Make the deal', text: 'Meet up and exchange.' },
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? '').trim();
  const category = (CATEGORIES as readonly string[]).includes(sp.category ?? '') ? sp.category! : '';
  const products = getProducts(q, category);

  const chipHref = (c: string) => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (c) p.set('category', c);
    const s = p.toString();
    return (s ? `/?${s}` : '/') + '#products';
  };

  return (
    <>
      {!q && (
        <section className="hero">
          <div className="container hero-inner">
            <div>
              <span className="badge"><Recycle /> Second-hand marketplace</span>
              <h1>Give your items a <em>second life</em>.</h1>
              <p>
                Find great deals on used products from people near you — or post what you no longer need and sell it
                in minutes. Chat with the seller directly on WhatsApp.
              </p>
              <div className="hero-cta">
                <a href="#products" className="btn btn-primary">Browse products</a>
                <Link href="/sell" className="btn btn-outline">Sell something</Link>
              </div>
            </div>
            <div className="hero-art" aria-hidden="true">
              {STEPS.map(({ icon: Icon, title, text }) => (
                <div className="hero-tile" key={title}>
                  <div className="ic"><Icon size={22} /></div>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="container" id="products">
        <nav className="chips" aria-label="Categories">
          {['', ...CATEGORIES].map((c) => {
            const Icon = CATEGORY_ICONS[c || 'All'];
            return (
              <Link key={c || 'all'} href={chipHref(c)} scroll={false} className={`chip ${c === category ? 'active' : ''}`}>
                <Icon /> {c || 'All'}
              </Link>
            );
          })}
        </nav>

        <div className="section-head">
          <h2>{q ? `Results for “${q}”` : category || 'Latest products'}</h2>
          {products.length > 0 && (
            <span className="count">{products.length} item{products.length > 1 ? 's' : ''}</span>
          )}
        </div>

        <div className="grid">
          {products.length ? (
            products.map((p) => <ProductCard key={p.id} p={p} />)
          ) : (
            <div className="empty">
              <div className="ic">{q || category ? <SearchX size={34} /> : <PackageOpen size={34} />}</div>
              <h3>{q || category ? 'No products found' : 'No products yet'}</h3>
              <p>{q || category ? 'Try another search or category.' : 'Be the first to post something for sale!'}</p>
              <Link href="/sell" className="btn btn-primary"><Plus size={18} /> Sell your item</Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
