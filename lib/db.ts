import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Product, PublicUser } from './shared';

export const DATA_DIR = path.join(process.cwd(), 'data');
export const UPLOAD_DIR = path.join(process.cwd(), 'uploads');

function open() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(path.join(DATA_DIR, 'okaziyo.db'));
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      location TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Other',
      condition TEXT NOT NULL DEFAULT 'Used - Good',
      location TEXT NOT NULL,
      images TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  return db;
}

// Reuse one connection across hot reloads in dev.
const g = globalThis as unknown as { __okaziyoDb?: DatabaseSync };
export const db = g.__okaziyoDb ?? open();
g.__okaziyoDb = db;

export type UserRow = PublicUser & { password_hash: string };
type ProductRow = Omit<Product, 'images'> & { images: string };

function toProduct(r: ProductRow): Product {
  return { ...r, images: JSON.parse(r.images || '[]') };
}

export function toPublicUser(u: UserRow): PublicUser {
  return { id: u.id, name: u.name, phone: u.phone, location: u.location, created_at: u.created_at };
}

export function getProducts(q = '', category = ''): Product[] {
  const where: string[] = [];
  const params: string[] = [];
  if (q) {
    where.push('(name LIKE ? OR description LIKE ? OR location LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (category) {
    where.push('category = ?');
    params.push(category);
  }
  const sql = `SELECT * FROM products ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY id DESC LIMIT 200`;
  return (db.prepare(sql).all(...params) as unknown as ProductRow[]).map(toProduct);
}

export function getProduct(id: number): Product | null {
  const r = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as unknown as ProductRow | undefined;
  return r ? toProduct(r) : null;
}

export function getProductsByUser(userId: number): Product[] {
  return (db.prepare('SELECT * FROM products WHERE user_id = ? ORDER BY id DESC').all(userId) as unknown as ProductRow[]).map(toProduct);
}

export function getUserById(id: number): UserRow | null {
  return (db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRow | undefined) ?? null;
}

export function getUserByPhone(phone: string): UserRow | null {
  return (db.prepare('SELECT * FROM users WHERE phone = ?').get(phone) as unknown as UserRow | undefined) ?? null;
}
