'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import siteMetadata from '@/lib/siteMetadata';
import Scribble from '@/components/ui/scribble';
import Wordmark from './wordmark';

/** Full width at the top of the page, then a smaller floating bar once you scroll. */
const Header = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    // Shrinks a little later than it grows back, so it can't flicker at the edge.
    const update = () => setScrolled(was => window.scrollY > (was ? 12 : 40));
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header className='lp-header' data-scrolled={scrolled || undefined}>
      <div className='lp-bar'>
        <Wordmark />
        <nav aria-label='Main'>
          <a className='ui-link lp-bar-extra' href='#try'>
            Try it
            <Scribble />
          </a>
          <a className='ui-link lp-bar-extra' href={siteMetadata.github} target='_blank' rel='noopener noreferrer'>
            GitHub
            <Scribble />
          </a>
          <Link className='ui-link' href='/signin'>
            Sign in
            <Scribble />
          </Link>
          <Link className='ui-button' data-small='' href='/dashboard'>
            Start a board
          </Link>
        </nav>
      </div>
    </header>
  );
};

export default Header;
