import { Anek_Latin, Anek_Devanagari } from 'next/font/google';
import './globals.css';
import './theme.css';
import { AppProvider } from '@/context/AppContext';
import AppShell from '@/components/AppShell';

const anek = Anek_Latin({ subsets: ['latin'], variable: '--font-anek' });
const anekDeva = Anek_Devanagari({ subsets: ['devanagari'], variable: '--font-anek-deva' });

export const metadata = {
  title: 'Pariksha AI: tests from your own documents',
  description: 'Upload a manual and get up to 100 test questions from it. Built for officers in India\'s official statistics system.',
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#ffffff',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light" className={`${anek.variable} ${anekDeva.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('pariksha_theme');if(t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
