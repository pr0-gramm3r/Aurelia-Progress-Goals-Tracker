import type { Metadata } from 'next';
import { JetBrains_Mono, Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import ParticleAuraCanvas from '@/components/ParticleAuraCanvas.tsx';
import AuraLightingLayer from '@/components/AuraLightingLayer.tsx';
import { WorkspaceProvider } from '@/components/WorkspaceProvider.tsx';
import AppShell from '@/components/AppShell.tsx';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Aurelia — Progress & Goals Tracker',
  description:
    'A glassmorphic multi-page progress tracker with interactive analytics, weekly/monthly/yearly targets, to-do management, private notes vault, aura lighting, and 3D particles.',
  openGraph: {
    title: 'Aurelia — Progress & Goals Tracker',
    description:
      'A glassmorphic multi-page progress tracker with interactive analytics, weekly/monthly/yearly targets, to-do management, private notes vault, aura lighting, and 3D particles.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aurelia — Progress & Goals Tracker',
    description:
      'A glassmorphic multi-page progress tracker with interactive analytics, weekly/monthly/yearly targets, to-do management, private notes vault, aura lighting, and 3D particles.',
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
      className={`${outfit.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#050814] text-slate-100 antialiased selection:bg-sky-500/30 selection:text-sky-100"
      >
        <AuraLightingLayer />
        <ParticleAuraCanvas />
        <WorkspaceProvider>
          <AppShell>{children}</AppShell>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
