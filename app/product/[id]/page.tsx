import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, MapPin, Phone, ShieldCheck, Tag } from 'lucide-react';
import { getProduct, getUserById } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { formatPrice, initial, parseSqlDate, timeAgo } from '@/lib/shared';
import Gallery from '@/components/Gallery';
import DeleteButton from '@/components/DeleteButton';
import { CATEGORY_ICONS, WhatsAppIcon } from '@/components/icons';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct(Number((await params).id));
  return { title: p ? p.name : 'Product not found' };
}

export default async function ProductPage({ params }: Props) {
  const product = getProduct(Number((await params).id));
  if (!product) notFound();
  const seller = getUserById(product.user_id);
  if (!seller) notFound();
  const me = await getCurrentUser();
  const isOwner = me?.id === product.user_id;

  const message = `Hello ${seller.name}, I saw your "${product.name}" for ${formatPrice(product.price)} on Okaziyo. Is it still available?`;
  const waLink = `https://wa.me/${seller.phone}?text=${encodeURIComponent(message)}`;
  const since = parseSqlDate(seller.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const CatIcon = CATEGORY_ICONS[product.category] ?? Tag;

  return (
    <div className="container">
      <Link href="/" className="back-link"><ArrowLeft size={18} /> Back to products</Link>

      <div className="detail">
        <div className="d-gallery">
          <Gallery images={product.images} alt={product.name} />
        </div>

        <div className="panel d-desc">
          <p className="label">Description</p>
          <p className="desc">
            {product.description || <span className="muted">The seller did not add a description. Ask them on WhatsApp!</span>}
          </p>
        </div>

        <aside className="detail-info d-info">
          <div className="panel">
            <div className="badges">
              <span className="badge"><CheckCircle2 /> {product.condition}</span>
              <span className="badge" style={{ background: '#fff', border: '1px solid var(--line)', color: 'var(--muted)' }}>
                <CatIcon /> {product.category}
              </span>
            </div>
            <h1 style={{ marginTop: 12 }}>{product.name}</h1>
            <div className="detail-price">{formatPrice(product.price)}</div>
            <div className="meta-row" style={{ marginBottom: 18 }}>
              <MapPin size={16} /> {product.location}
              <span className="dot" />
              <Clock size={16} /> {timeAgo(product.created_at)}
            </div>
            {isOwner ? (
              <>
                <div className="alert success show" style={{ marginBottom: 12 }}>This is your listing.</div>
                <DeleteButton id={product.id} redirectTo="/sell#my-listings" label="Delete listing (sold)" />
              </>
            ) : (
              <a className="btn btn-whatsapp" href={waLink} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon /> Buy — chat on WhatsApp
              </a>
            )}
          </div>

          <div className="panel">
            <p className="label">Seller</p>
            <div className="seller">
              <div className="avatar lg">{initial(seller.name)}</div>
              <div>
                <strong>{seller.name}</strong>
                <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CalendarDays size={14} /> Member since {since}
                </span>
              </div>
            </div>
            <div className="seller-rows">
              <div className="seller-row"><span className="ic"><MapPin size={18} /></span><span>{seller.location}</span></div>
              <div className="seller-row"><span className="ic"><Phone size={18} /></span><span>+{seller.phone}</span></div>
            </div>
          </div>

          <div className="safety">
            <ShieldCheck size={18} />
            <span><strong>Stay safe:</strong> meet in a public place, check the item carefully, and never send money before seeing it.</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
