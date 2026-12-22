import type { Metadata } from 'next';
import {
  Instrument_Sans,
  Noto_Sans_Myanmar,
  Source_Code_Pro,
  Wix_Madefor_Display,
} from 'next/font/google';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { BQMSProvider } from '@/lib/bqms-store';
import './globals.css';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-instrument-sans',
});

const wixMadeforDisplay = Wix_Madefor_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-wix-madefor-display',
});

const sourceCodePro = Source_Code_Pro({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-source-code-pro',
});

const notoSansMyanmar = Noto_Sans_Myanmar({
  subsets: ['myanmar'],
  weight: ['400', '600', '700'],
  variable: '--font-noto-sans-myanmar',
});

export const metadata: Metadata = {
  title: 'Umbra Bank BQMS',
  description:
    'Umbra Bank Branch Queue Management System featuring self-service customer kiosk, split-flap real-time queue display, teller operations console, service history, and admin monitoring.',
  openGraph: {
    title: 'Umbra Bank BQMS',
    description:
      'Umbra Bank Branch Queue Management System featuring self-service customer kiosk, split-flap real-time queue display, teller operations console, service history, and admin monitoring.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Umbra Bank BQMS',
    description:
      'Umbra Bank Branch Queue Management System featuring self-service customer kiosk, split-flap real-time queue display, teller operations console, service history, and admin monitoring.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${wixMadeforDisplay.variable} ${sourceCodePro.variable} ${notoSansMyanmar.variable}`}
      suppressHydrationWarning
    >
      <body
        className="bg-light-surface text-light-on-surface font-body antialiased"
        suppressHydrationWarning
      >
        <ErrorBoundary>
          <BQMSProvider>{children}</BQMSProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
