'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { SigninSchema } from '@repo/types';
import toast from 'react-hot-toast';
import { signinUser } from '@/api/auth';
import { Input } from '@/components/forms/input';
import AuthShell from './auth-shell';

const Signin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const router = useRouter();

  const signin = useMutation({
    mutationFn: signinUser,
    onSuccess: data => {
      localStorage.setItem('token', `Bearer ${data.token}`);
      router.push('/dashboard');
    },
    onError: err => {
      setPassword('');
      toast.error(err.message);
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = SigninSchema.safeParse({ email, password });
    if (!result.success) {
      const found = result.error.format();
      setErrors({ email: found.email?._errors[0], password: found.password?._errors[0] });
      return;
    }
    setErrors({});
    signin.mutate({ email, password });
  };

  return (
    <AuthShell
      title='Welcome back.'
      text='Your boards are where you left them.'
      other={{ ask: 'New here?', label: 'Make an account', href: '/signup' }}
      drawing='house-close'
    >
      <form className='ui-form' onSubmit={submit} noValidate>
        <Input title='Email' type='email' placeholder='you@example.com' autoComplete='email' required value={email} error={errors.email} onChange={e => setEmail(e.target.value)} />
        <Input title='Password' type='password' autoComplete='current-password' required value={password} error={errors.password} onChange={e => setPassword(e.target.value)} />
        <button className='ui-button' type='submit' disabled={signin.isPending}>
          {signin.isPending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
};

export default Signin;
