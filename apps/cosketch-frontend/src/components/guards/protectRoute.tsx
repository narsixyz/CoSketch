'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { authorize } from '@/api/auth';
import Loading from '@/components/ui/loading';

const ProtectRoute = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  const { mutate } = useMutation({
    mutationFn: authorize,
    onSuccess: () => setAllowed(true),
    onError: () => {
      toast.error('Sign in to see your boards');
      router.replace('/signin');
    },
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) mutate({ token });
    else router.replace('/signin');
  }, [mutate, router]);

  return allowed ? children : <Loading label='Opening your boards' />;
};

export default ProtectRoute;
