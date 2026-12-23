import { Host_Grotesk, Reenie_Beanie, Caveat } from 'next/font/google';

/** Everything set in type: a plain, confident grotesque. */
export const host = Host_Grotesk({ subsets: ['latin'], display: 'swap', variable: '--font-host' });

/** Handwriting: text on the canvas, and in the page's drawings. */
export const pencil = Reenie_Beanie({ subsets: ['latin'], weight: '400', display: 'swap', variable: '--font-pencil' });

/** Headlines and the name in the logo: the same kind of hand, with a thicker marker. */
export const marker = Caveat({ subsets: ['latin'], weight: '700', display: 'swap', variable: '--font-marker' });
