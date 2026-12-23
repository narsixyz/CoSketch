import type { CanvasMessage } from '@/hooks/useSocket';
import ShareButton from '../share-button';
import Toolbar from '../toolbar/toolbar';
import BackButton from './back-button';
import GridButton from './grid-button';
import HistoryButtons from './history-buttons';
import People from './people';
import ThemeButton from './theme-button';

interface HeaderProps {
  roomId: string;
  sendMessage: (message: CanvasMessage) => void;
}

/** The tools sit here on wide screens. On phones and tablets they are along the bottom. */
const CanvasHeader = ({ roomId, sendMessage }: HeaderProps) => (
  <header className='canvas-header'>
    <div>
      <BackButton />
      <HistoryButtons />
    </div>
    <div className='hidden lg:block'>
      <Toolbar roomId={roomId} sendMessage={sendMessage} />
    </div>
    <div>
      <div className='hidden lg:block'>
        <People />
      </div>
      <GridButton />
      <ThemeButton />
      <ShareButton roomId={roomId} />
    </div>
  </header>
);

export default CanvasHeader;
