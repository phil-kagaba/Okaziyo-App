import fs from 'node:fs/promises';
import path from 'node:path';
import { db, getProduct, UPLOAD_DIR } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: 'Please log in first.' }, { status: 401 });

  const product = getProduct(Number((await params).id));
  if (!product) return Response.json({ error: 'Product not found.' }, { status: 404 });
  if (product.user_id !== user.id)
    return Response.json({ error: 'You can only delete your own products.' }, { status: 403 });

  db.prepare('DELETE FROM products WHERE id = ?').run(product.id);
  await Promise.all(
    product.images.map((img) => fs.unlink(path.join(UPLOAD_DIR, path.basename(img))).catch(() => {})),
  );
  return Response.json({ ok: true });
}
