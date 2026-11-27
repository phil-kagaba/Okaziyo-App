import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <span>© {new Date().getFullYear()} Okaziyo — buy & sell used items near you.</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={16} /> Meet in a safe public place and check the item before you pay.
        </span>
      </div>
    </footer>
  );
}
