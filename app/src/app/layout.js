import './globals.css';
import { AppProvider } from '@/context/AppContext';
import Shell from '@/components/Shell';

export const metadata = {
  title: 'Pariksha AI: find your skill gap, then close it',
  description: "Competency tests, skill gaps and iGOT Karmayogi courses for officers in India's Official Statistical System.",
  icons: { icon: '/logo.png', shortcut: '/logo.png', apple: '/logo.png' },
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#f8f4ee' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <AppProvider><Shell>{children}</Shell></AppProvider>
      </body>
    </html>
  );
}
