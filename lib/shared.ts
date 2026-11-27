// Constants and formatters that are safe to use on both server and client.

export const CATEGORIES = [
  'Phones',
  'Electronics',
  'Computers',
  'Fashion',
  'Home & Furniture',
  'Vehicles',
  'Books',
  'Sports',
  'Other',
] as const;

export const CONDITIONS = ['Like new', 'Used - Good', 'Used - Fair', 'For parts'] as const;

export type Product = {
  id: number;
  user_id: number;
  name: string;
  price: number;
  description: string;
  category: string;
  condition: string;
  location: string;
  images: string[];
  created_at: string;
};

export type PublicUser = {
  id: number;
  name: string;
  phone: string;
  location: string;
  created_at: string;
};

export function formatPrice(n: number) {
  return n.toLocaleString('en-US') + ' RWF';
}

export function parseSqlDate(s: string) {
  return new Date(s.replace(' ', 'T') + 'Z');
}

export function timeAgo(sqlDate: string) {
  const d = parseSqlDate(sqlDate);
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  if (s < 86400 * 30) return Math.floor(s / 86400) + ' days ago';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function initial(name: string) {
  return (name || '?').trim().charAt(0).toUpperCase();
}

// wa.me needs digits in international format. Local Rwandan numbers (07xx...) get 250.
export function normalizePhone(raw: unknown) {
  let digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length === 10) digits = '250' + digits.slice(1);
  return digits;
}
