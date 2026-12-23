'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'react-hot-toast';
import { Input } from '@/components/forms/input';
import Dialog from '@/components/ui/dialog';
import { useRooms } from '@/hooks/useRooms';

const CreateRoomDialogBox = ({ onClose }: { onClose: () => void }) => {
  const [name, setName] = useState('');
  const { createRoom } = useRooms();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    onClose();
    toast.promise(createRoom(name.trim()), {
      loading: 'Making your board…',
      success: 'Board ready',
      error: err => err.message || 'The board could not be made. Try again.',
    });
  };

  return (
    <Dialog title='New board' text='Give it a name you will recognise later.' onClose={onClose}>
      <form onSubmit={submit}>
        <Input title='Name' placeholder='Kitchen plan' autoFocus value={name} onChange={e => setName(e.target.value)} />
        <div className='ui-dialog-actions'>
          <button type='button' className='ui-button' data-quiet='' data-small='' onClick={onClose}>
            Cancel
          </button>
          <button className='ui-button' data-small='' disabled={!name.trim()}>
            Make board
          </button>
        </div>
      </form>
    </Dialog>
  );
};

export default CreateRoomDialogBox;
