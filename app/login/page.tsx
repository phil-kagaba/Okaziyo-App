import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import AuthForm from './AuthForm';

export const metadata: Metadata = { title: 'Log in' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; mode?: string }>;
}) {
  const sp = await searchParams;
  const next = sp.next?.startsWith('/') && !sp.next.startsWith('//') ? sp.next : '/';
  if (await getCurrentUser()) redirect(next);

  return (
    <div className="auth-wrap">
      <AuthForm next={next} initialMode={sp.mode === 'register' ? 'register' : 'login'} />
    </div>
  );
}
