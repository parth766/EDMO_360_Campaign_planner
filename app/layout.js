import { DM_Sans } from 'next/font/google';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
});

export const metadata = {
  title: 'EDMO 360 · Connected University Campaign Planner',
  description:
    'Turn an event brief into reviewed, compliant, launch-ready admissions campaigns for Connected University.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
