import Link from 'next/link';
import { SearchX } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="container" style={{ padding: '40px 20px 60px' }}>
      <div className="empty">
        <div className="ic"><SearchX size={34} /></div>
        <h3>Page not found</h3>
        <p>This product may have been sold or removed.</p>
        <Link href="/" className="btn btn-primary">See other products</Link>
      </div>
    </div>
  );
}
