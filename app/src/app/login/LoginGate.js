'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import LoginPage from '@/components/LoginPage';

export default function LoginGate({ errorCode }) {
  const { ready, user } = useApp();
  const router = useRouter();
  useEffect(() => { if (user) router.replace('/dashboard'); }, [user, router]);
  if (!ready || user) return <div className="boot" role="status">Loading…</div>;
  return <LoginPage errorCode={errorCode} />;
}
