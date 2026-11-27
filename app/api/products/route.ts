import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { db, getProducts, UPLOAD_DIR } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { CATEGORIES, CONDITIONS } from '@/lib/shared';

const MAX_FILES = 5;
const MAX_SIZE = 6 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

export async function GET(req: Request) {
  const url = new URL(req.url);
  const category = url.searchParams.get('category') ?? '';
  const products = getProducts(
    url.searchParams.get('q')?.trim() ?? '',
    (CATEGORIES as readonly string[]).includes(category) ? category : '',
  );
  return Response.json({ products });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: 'Please log in first.' }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: 'Invalid form data.' }, { status: 400 });
  }

  const files = form.getAll('images').filter((f): f is File => f instanceof File && f.size > 0);
  const name = String(form.get('name') ?? '').trim().slice(0, 120);
  const price = Math.round(Number(String(form.get('price') ?? '').replace(/[^\d.]/g, '')));
  const description = String(form.get('description') ?? '').trim().slice(0, 3000);
  const categoryIn = String(form.get('category') ?? '');
  const conditionIn = String(form.get('condition') ?? '');
  const category = (CATEGORIES as readonly string[]).includes(categoryIn) ? categoryIn : 'Other';
  const condition = (CONDITIONS as readonly string[]).includes(conditionIn) ? conditionIn : 'Used - Good';
  const location = (String(form.get('location') ?? '').trim() || user.location).slice(0, 120);

  let error: string | null = null;
  if (files.length === 0) error = 'Add at least one photo of your product.';
  else if (files.length > MAX_FILES) error = `You can upload up to ${MAX_FILES} photos.`;
  else if (files.some((f) => !EXT[f.type])) error = 'Only JPG, PNG, WEBP or GIF images are allowed.';
  else if (files.some((f) => f.size > MAX_SIZE)) error = 'Each photo must be under 6 MB.';
  else if (name.length < 2) error = 'Please enter the product name.';
  else if (!Number.isFinite(price) || price <= 0) error = 'Please enter a valid price.';
  if (error) return Response.json({ error }, { status: 400 });

  const images: string[] = [];
  for (const f of files) {
    const filename = crypto.randomBytes(12).toString('hex') + EXT[f.type];
    await fs.writeFile(path.join(UPLOAD_DIR, filename), Buffer.from(await f.arrayBuffer()));
    images.push('/uploads/' + filename);
  }

  const info = db
    .prepare(
      'INSERT INTO products (user_id, name, price, description, category, condition, location, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(user.id, name, price, description, category, condition, location, JSON.stringify(images));
  return Response.json({ id: Number(info.lastInsertRowid) });
}
