import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import Mark from '@/components/landing-page/mark';
import Tooltip from '../toolbar/tooltip';

/** Back to the dashboard. The board and everything on it stays as it is. */
const BackButton = () => (
  <div className='group relative'>
    <Link className='canvas-panel canvas-btn canvas-single gap-1 pr-2 pl-1.5' href='/dashboard' aria-label='Back to your boards'>
      <ChevronLeft size={18} />
      <Mark size={28} />
    </Link>
    <Tooltip tooltip='Your boards' />
  </div>
);

export default BackButton;
