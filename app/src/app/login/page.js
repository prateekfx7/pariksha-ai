import LoginGate from './LoginGate';

export const metadata = { title: 'Sign in | Pariksha AI' };

export default async function Page({ searchParams }) {
  const { error } = await searchParams;
  return <LoginGate errorCode={typeof error === 'string' ? error : ''} />;
}
