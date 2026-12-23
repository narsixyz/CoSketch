'use client';

import { useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import DeleteRoomDialogBox from '@/components/dialogbox/delete-room-dialogbox';
import useJoinRoomMutation from '@/hooks/useJoinRoom';
import type { RoomData } from '@/hooks/useRooms';
import RoomPreview from './room-preview';

/** "Asha, Dev and 3 more", leaving out the person reading it. */
function company(names: string[], me: string) {
  const mine = names.indexOf(me);
  const others = names.filter((_, i) => i !== mine);
  if (!others.length) return 'Only you';
  if (others.length <= 2) return `With ${others.join(' and ')}`;
  return `With ${others[0]}, ${others[1]} and ${others.length - 2} more`;
}

const RoomCard = ({ room, username }: { room: RoomData; username: string }) => {
  const [copied, setCopied] = useState(false);
  const [removing, setRemoving] = useState(false);
  const { mutate: joinRoom, isPending } = useJoinRoomMutation();

  const date = new Date(room.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(room.roomId);
      setCopied(true);
      toast.success('Room code copied');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('The code could not be copied');
    }
  };

  return (
    <article className='ui-room'>
      <button className='ui-preview' aria-label={`Open ${room.slug}`} disabled={isPending} onClick={() => joinRoom(room.roomId)}>
        <RoomPreview roomId={room.roomId} />
      </button>
      <div className='ui-room-foot'>
        <div>
          <h2 title={room.slug}>{room.slug}</h2>
          <p title={room.participants.join(', ')}>{company(room.participants, username)}</p>
          <p>Made {date}</p>
        </div>
        <div>
          <button className='ui-icon' aria-label={`Copy the room code for ${room.slug}`} title='Copy room code' onClick={copy}>
            {copied ? <Check size={18} /> : <Copy size={18} />}
          </button>
          <button className='ui-icon' data-danger='' aria-label={`Remove ${room.slug}`} title='Remove board' onClick={() => setRemoving(true)}>
            <Trash2 size={18} />
          </button>
        </div>
      </div>
      {removing && <DeleteRoomDialogBox roomId={room.roomId} name={room.slug} onClose={() => setRemoving(false)} />}
    </article>
  );
};

export default RoomCard;
