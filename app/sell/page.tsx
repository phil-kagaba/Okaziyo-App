import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getProductsByUser } from '@/lib/db';
import { formatPrice } from '@/lib/shared';
import DeleteButton from '@/components/DeleteButton';
import SellForm from './SellForm';

export const metadata: Metadata = { title: 'Sell your item' };

export default async function SellPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/sell');
  const mine = getProductsByUser(user.id);

  return (
    <div className="container">
      <h1 className="page-title">Sell your item</h1>
      <p className="page-sub">Add clear photos, a name and a price. Buyers will reach you on WhatsApp.</p>

      <div className="sell-layout">
        <SellForm defaultLocation={user.location} />

        <aside className="panel" id="my-listings">
          <p className="label">My listings ({mine.length})</p>
          <div className="my-list">
            {mine.length ? (
              mine.map((p) => (
                <div className="my-item" key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.images[0]} alt="" />
                  <div className="info">
                    <Link href={`/product/${p.id}`}>{p.name}</Link>
                    <small>{formatPrice(p.price)}</small>
                  </div>
                  <DeleteButton id={p.id} small />
                </div>
              ))
            ) : (
              <p className="muted" style={{ margin: 0 }}>You have not posted anything yet. Your products will show here.</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
