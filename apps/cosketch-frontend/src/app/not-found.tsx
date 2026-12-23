import Link from 'next/link';
import Drawing from '@/components/landing-page/board/drawing';

const NotFound = () => (
  <main className='ui-center ui-lost'>
    <h1 className='ui-title'>Someone rubbed this out.</h1>
    <p>There is no page at this address.</p>
    <Drawing name='lost' />
    <Link className='ui-button' href='/'>
      Go to the front page
    </Link>
  </main>
);

export default NotFound;
