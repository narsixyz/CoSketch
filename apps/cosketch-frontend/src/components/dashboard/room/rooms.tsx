'use client';

import { useState } from 'react';
import CreateRoomDialogBox from '@/components/dialogbox/create-room-dialogbox';
import JoinRoomDialogBox from '@/components/dialogbox/join-room-dialogBox';
import Drawing from '@/components/landing-page/board/drawing';
import { useRooms } from '@/hooks/useRooms';
import RoomCard from './room-card';

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};

const Rooms = () => {
  const { userName, rooms, isLoading, isError, isRefetching, refetch } = useRooms();
  const [open, setOpen] = useState<'new' | 'join' | null>(null);
  const first = userName.trim().split(/\s+/)[0] ?? '';
  const name = first && first[0].toUpperCase() + first.slice(1);

  return (
    <>
      <section className='ui-greeting'>
        <div>
          <h1 className='ui-title'>
            {greeting()}
            {name && `, ${name}`}.
          </h1>
          <p>{isLoading ? 'Fetching your boards…' : isError || rooms.length ? 'Open a board, or send its code to someone.' : 'Start a board, or join one with a code.'}</p>
        </div>
        <div>
          <button className='ui-button' data-quiet='' onClick={() => setOpen('join')}>
            Join with a code
          </button>
          <button className='ui-button' onClick={() => setOpen('new')}>
            New board
          </button>
        </div>
      </section>

      {isLoading ? (
        <div className='ui-rooms ui-skeleton' aria-hidden='true'>
          {[0, 1, 2].map(i => (
            <div key={i} className='ui-preview' />
          ))}
        </div>
      ) : isError ? (
        <section className='ui-empty'>
          <h2>Your boards did not load.</h2>
          <p>Check your connection, then try again. Nothing on them has changed.</p>
          <button className='ui-button' disabled={isRefetching} onClick={() => refetch()}>
            {isRefetching ? 'Trying…' : 'Try again'}
          </button>
        </section>
      ) : rooms.length ? (
        <section className='ui-rooms' aria-label='Your boards'>
          {rooms.map(room => (
            <RoomCard key={room.roomId} room={room} username={userName} />
          ))}
        </section>
      ) : (
        <section className='ui-empty'>
          <Drawing name='sheet' />
          <h2>No boards yet.</h2>
          <p>Make the first one and it will wait for you here.</p>
        </section>
      )}

      {open === 'new' && <CreateRoomDialogBox onClose={() => setOpen(null)} />}
      {open === 'join' && <JoinRoomDialogBox onClose={() => setOpen(null)} />}
    </>
  );
};

export default Rooms;
