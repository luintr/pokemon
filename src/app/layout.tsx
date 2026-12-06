import './main.scss';

import GridDebugger from '@Layout/GridDebugger';
import type { Metadata } from 'next';

import { fontVariables, JP_FONTS_URL } from './fonts';
import GSAP from '@Layout/Gsap';
import Layout from '@Layout/index';
import { PokeProvider } from '@Api/store';

export const metadata: Metadata = {
  title: 'Pokédex',
  description: 'Browse every Pokémon: stats, bio, evolutions.',
};

export default function RootLayout({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <html lang="en" className={fontVariables}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={JP_FONTS_URL} />
      </head>
      <body>
        <PokeProvider>
          <Layout>{children}</Layout>
        </PokeProvider>
        <GridDebugger />
        <GSAP />
      </body>
    </html>
  );
}
