import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { formatPrice, timeAgo, type Product } from '@/lib/shared';

export default function ProductCard({ p }: { p: Product }) {
  return (
    <Link className="card" href={`/product/${p.id}`}>
      <div className="card-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[0]} alt={p.name} loading="lazy" />
        <span className="badge">{p.condition}</span>
      </div>
      <div className="card-body">
        <div className="card-title">{p.name}</div>
        <div className="card-price">{formatPrice(p.price)}</div>
        <div className="card-meta">
          <MapPin size={14} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.location} · {timeAgo(p.created_at)}</span>
        </div>
      </div>
    </Link>
  );
}
