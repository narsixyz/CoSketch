import { envSiteUrl } from '@/config';

if (!envSiteUrl) {
  throw new Error(
    '❌ NEXT_PUBLIC_SITE_URL is missing or empty! Check your .env file.',
  );
}

const SITE_URL = envSiteUrl.replace(/\/$/, '');

const siteMetadata = {
  title: 'CoSketch',
  description:
    'A real-time collaborative sketching tool for teams to brainstorm, draw, and create together.',

  header: 'CoSketch',

  slogan: `Sketch Together, Think Better`,

  developer: 'Narsi Bhati',

  siteUrl: SITE_URL,

  language: 'en-US',
  locale: 'en-US',

  socialBanner: `${SITE_URL}/images/social-banner.webp`,

  // social links
  github: 'https://github.com/narsixyz/CoSketch',
  linkedIn: 'https://www.linkedin.com/in/narsixyz',
  twitter: 'https://x.com/narsixyz',

  demoVideo: 'https://www.youtube.com/watch?v=m_uOsRsr8bw',

  // contacts
  email: 'narsibhati2000@gmail.com',
};

export default siteMetadata;
