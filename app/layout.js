import { Outfit, Quicksand, VT323 } from 'next/font/google';
import './globals.css';

// Memuat Google Fonts dengan optimalisasi Next.js
const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-heading',
  weight: ['400', '600', '700'],
  display: 'swap',
});

const quicksand = Quicksand({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const vt323 = VT323({
  subsets: ['latin'],
  variable: '--font-pixel',
  weight: ['400'],
  display: 'swap',
});

export const metadata = {
  title: 'StudySpace - Cozy Retro-Modern Study Hub',
  description: 'Asisten belajar piksel personal dengan timer Pomodoro, AI Lofi Kuma, Todo list, dan statistik produktivitas.',
  keywords: 'StudySpace, Pomodoro, AI Study, Lofi Kuma, Cozy Study, Tracker Belajar',
  authors: [{ name: 'StudySpace Team' }]
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${outfit.variable} ${quicksand.variable} ${vt323.variable}`}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
