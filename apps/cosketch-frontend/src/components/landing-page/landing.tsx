import Link from 'next/link';
import siteMetadata from '@/lib/siteMetadata';
import Drawing from './board/drawing';
import SharedBoard from './board/shared-board';
import Header from './header';
import './landing.css';

const HOUSE_LABEL =
  'A house taken apart into its ground floor, first floor and roof, drawn from above. Someone has circled the stair in orange and asked if it could be wider. Someone else has answered in blue: yes, by 20 cm.';

const Landing = () => (
  <div className='lp'>
    <Header />

    <main>
      <section className='lp-row'>
        <div className='lp-frame lp-hero'>
          <h1>
            <span>Sketch the idea together,</span> <span>before it gets away.</span>
          </h1>
          <p>
            CoSketch is a whiteboard you share in the browser. Send a room code, and everyone draws on the same board, from house plans to system
            diagrams.
          </p>
          <div className='lp-actions'>
            <Link className='ui-button' href='/dashboard'>
              Start a board
            </Link>
            <a className='ui-button' data-quiet='' href={siteMetadata.demoVideo} target='_blank' rel='noopener noreferrer'>
              Watch the demo
            </a>
          </div>
          <Drawing live className='lp-wide' name='house' label={HOUSE_LABEL} />
          <Drawing live className='lp-tall' name='house-close' label={HOUSE_LABEL} />
        </div>
      </section>

      <section id='try' className='lp-frame lp-part'>
        <h2>
          <span>Draw on yours.</span> <span>It lands on theirs.</span>
        </h2>
        <p>Share your room code and work on one board.</p>
        <SharedBoard />
      </section>

      <section className='lp-frame lp-part'>
        <h2>Sketch whatever you are working out.</h2>
        <p>A compiler, a network, a Solana transaction.</p>
        <div className='lp-drawings'>
          <Drawing className='lp-wide' name='compiler' label='A compiler in four drawings: source code, tokens, a syntax tree and a chip.' />
          <Drawing className='lp-tall' name='compiler-tall' label='A compiler in four drawings: source code, tokens, a syntax tree and a chip.' />
          <Drawing name='network' label='A laptop and a phone reach a router, which leads to servers and a database.' />
          <Drawing name='solana' label='A wallet signs, a program runs, one account goes down by one and a friend goes up by one, and it all lands in slot 409.' />
        </div>
      </section>
    </main>
  </div>
);

export default Landing;
