'use client';

import { useState, type FormEvent } from 'react';
import { Input } from '@/components/forms/input';
import Dialog from '@/components/ui/dialog';
import useJoinRoomMutation from '@/hooks/useJoinRoom';

const JoinRoomDialogBox = ({ onClose }: { onClose: () => void }) => {
  const [code, setCode] = useState('');
  const { mutate: joinRoom, isPending } = useJoinRoomMutation();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim()) joinRoom(code.trim());
  };

  return (
    <Dialog title='Join a board' text='Whoever made it can copy the room code from Share, on the board itself.' onClose={onClose}>
      <form onSubmit={submit}>
        <Input title='Room code' placeholder='Paste it here' autoFocus autoComplete='off' spellCheck={false} value={code} onChange={e => setCode(e.target.value)} />
        <div className='ui-dialog-actions'>
          <button type='button' className='ui-button' data-quiet='' data-small='' onClick={onClose}>
            Cancel
          </button>
          <button className='ui-button' data-small='' disabled={!code.trim() || isPending}>
            {isPending ? 'Joining…' : 'Join board'}
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default JoinRoomDialogBox;
