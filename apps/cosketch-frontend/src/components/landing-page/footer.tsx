import Link from 'next/link';
import siteMetadata from '@/lib/siteMetadata';
import Drawing from './board/drawing';
import Scribble from '@/components/ui/scribble';
import Wordmark from './wordmark';

const LINKS = [
  ['GitHub', siteMetadata.github],
  ['X', siteMetadata.twitter],
  ['LinkedIn', siteMetadata.linkedIn],
  ['Email', `mailto:${siteMetadata.email}`],
];

const SHEET_LABEL =
  'A giant sheet of paper. One end of a house plan has already become walls, a sofa and a tree. A pencil is still drawing the rest while two people look on.';

const Footer = () => (
  <footer className='lp lp-footer'>
    <div className='lp-frame lp-last'>
      <div>
        <h2>Start with a blank sheet.</h2>
        <p>Open a board, send the code, and see what the room draws.</p>
        <Link className='ui-button' data-quiet='' href='/dashboard'>
          Start a board
        </Link>
      </div>
      <Drawing name='sheet' label={SHEET_LABEL} />
    </div>
    <div className='lp-frame lp-ledge'>
      <Wordmark light />
      <p>Made by {siteMetadata.developer}</p>
      <nav aria-label='Footer'>
        {LINKS.map(([name, href]) => (
          <a key={name} className='ui-link' href={href} {...(name === 'Email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
            {name}
            <Scribble />
          </a>
        ))}
      </nav>
    </div>
  </footer>
);

export default Footer;
