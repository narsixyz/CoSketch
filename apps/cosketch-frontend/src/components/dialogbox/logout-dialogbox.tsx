'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import ConfirmationDialog from './confirmation-dialog';

export const LogoutDialogBox = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const signOut = () => {
    localStorage.removeItem('token');
    // So the next person to sign in here never sees this person's boards.
    queryClient.clear();
    router.push('/');
  };

  return (
    <ConfirmationDialog
      isOpen={isOpen}
      title='Sign out?'
      message='Your boards stay saved. Sign in again to open them.'
      confirmText='Sign out'
      onConfirm={signOut}
      onCancel={onClose}
    />
  );
};
