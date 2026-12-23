'use client';

import { toast } from 'react-hot-toast';
import { useRooms } from '@/hooks/useRooms';
import ConfirmationDialog from './confirmation-dialog';

interface DeleteRoomDialogBoxProps {
  onClose: () => void;
  roomId: string;
  name: string;
}

const DeleteRoomDialogBox = ({ onClose, roomId, name }: DeleteRoomDialogBoxProps) => {
  const { leaveRoom } = useRooms();

  const remove = () => {
    onClose();
    toast.promise(leaveRoom(roomId), {
      loading: 'Removing the board…',
      success: 'Board removed',
      error: err => err.message || 'The board could not be removed. Try again.',
    });
  };

  return (
    <ConfirmationDialog
      isOpen
      danger
      title='Remove this board?'
      message={
        <>
          If you made “{name}”, it is deleted for everyone, with every drawing on it. If you joined it, it only leaves your list.
        </>
      }
      confirmText='Remove board'
      onConfirm={remove}
      onCancel={onClose}
    />
  );
};

export default DeleteRoomDialogBox;
