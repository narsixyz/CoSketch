import Link from 'next/link';
import Mark from './mark';

/** The CoSketch mark and name, for the landing page. */
const Wordmark = ({ light }: { light?: boolean }) => (
  <Link className='lp-wordmark' href='/' aria-label='CoSketch home'>
    <Mark size={34} light={light} />
    CoSketch
  </Link>
);

export default Wordmark;
