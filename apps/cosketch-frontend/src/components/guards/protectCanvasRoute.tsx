'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { verifyUserInRoom } from '@/api/room';
import Loading from '@/components/ui/loading';

const ProtectCanvasRoute = ({ children, roomId }: { children: ReactNode; roomId: string }) => {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  const { mutate } = useMutation({
    mutationFn: verifyUserInRoom,
    onSuccess: () => setAllowed(true),
    onError: (err: Error) => {
      toast.error(err.message || 'This board could not be opened');
      router.replace('/dashboard');
    },
  });

  useEffect(() => {
    if (localStorage.getItem('token')) mutate(roomId);
    else router.replace('/signin');
  }, [mutate, roomId, router]);

  return allowed ? children : <Loading label='Opening the board' />;
};

export default ProtectCanvasRoute;
